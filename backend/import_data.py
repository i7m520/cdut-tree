"""One-shot script: Import Excel data into MySQL."""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import pandas as pd
from sqlalchemy import text
from backend.config import Config
from backend.models.db import engine, init_db, SessionLocal, SchoolPeriod, MajorRecord


def create_database():
    """Create database if it doesn't exist."""
    from sqlalchemy import create_engine as ce
    uri = Config.SQLALCHEMY_DATABASE_URI.rsplit('/', 1)[0]
    tmp_engine = ce(uri)
    with tmp_engine.connect() as conn:
        conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{Config.MYSQL_DB}` "
                         f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"))
        conn.commit()
    tmp_engine.dispose()


def import_excel():
    df = pd.read_excel(Config.EXCEL_PATH, header=None, skiprows=3)
    col_map = {
        0: 'confirm', 1: 'major_name', 2: 'major_code', 3: 'year',
        4: 'duration', 5: 'school_name', 6: 'department', 7: 'dept_abbrev',
        8: 'dept_code', 9: 'attribution_college', 10: 'direction',
        11: 'notes', 12: 'evidence', 13: 'attribution_dept',
        14: 'end_year_date', 15: 'created_at', 16: 'updated_at',
        17: 'creator', 18: 'record_id'
    }
    df.rename(columns=col_map, inplace=True)
    df = df[df['confirm'] == '确定'].copy()
    df['year'] = pd.to_numeric(df['year'], errors='coerce')
    df = df.dropna(subset=['year'])
    df['year'] = df['year'].astype(int)

    for col in ['major_name', 'major_code', 'school_name', 'department',
                'dept_abbrev', 'dept_code', 'attribution_college', 'direction',
                'notes', 'evidence', 'attribution_dept', 'end_year_date',
                'duration', 'creator', 'record_id']:
        # 使用 .fillna(None) 是处理 nan 为 None 的更简洁和推荐的方法
        df[col] = df[col].where(pd.notna(df[col]), None)
        # 或者更直接地： df[col] = df[col].fillna(None)
        # 但是，对于对象类型（如字符串），fillna(None) 可能需要更具体的处理
        # 更好的方法是在创建 MajorRecord 实例时，对每个字段进行检查

    # 针对 created_at 和 updated_at 列确保它们是 datetime 或 None
    for col in ['created_at', 'updated_at']:
        df[col] = pd.to_datetime(df[col], errors='coerce')
        # 进一步确保所有 NaT (Not a Time) 也被转换为 None
        df[col] = df[col].where(pd.notna(df[col]), None)


    session = SessionLocal()
    try:
        session.execute(text("DELETE FROM major_records"))
        session.commit()

        records = []
        for _, row in df.iterrows():
            # 在这里对每个可能为 nan 的字段进行显式检查和转换
            # 使用 pd.isna() 来判断是否为 nan (包括 NaT)
            records.append(MajorRecord(
                major_name=row['major_name'],
                major_code=str(row['major_code']) if pd.notna(row['major_code']) else None,
                year=row['year'],
                duration=row['duration'] if pd.notna(row['duration']) else None,
                school_name=row['school_name'] if pd.notna(row['school_name']) else None,
                department=row['department'] if pd.notna(row['department']) else None,
                dept_abbrev=row['dept_abbrev'] if pd.notna(row['dept_abbrev']) else None,
                dept_code=str(row['dept_code']) if pd.notna(row['dept_code']) else None,
                attribution_college=row['attribution_college'] if pd.notna(row['attribution_college']) else None,
                direction=row['direction'] if pd.notna(row['direction']) else None,
                notes=row['notes'] if pd.notna(row['notes']) else None,
                evidence=row['evidence'] if pd.notna(row['evidence']) else None, # <-- 关键在于这里！
                attribution_dept=row['attribution_dept'] if pd.notna(row['attribution_dept']) else None,
                end_year_date=str(row['end_year_date']) if pd.notna(row['end_year_date']) else None,
                created_at=row['created_at'] if pd.notna(row['created_at']) else None,
                updated_at=row['updated_at'] if pd.notna(row['updated_at']) else None,
                creator=row['creator'] if pd.notna(row['creator']) else None,
                record_id=row['record_id'] if pd.notna(row['record_id']) else None,
            ))
        session.bulk_save_objects(records)
        session.commit()
        print(f"Imported {len(records)} major records.")
    finally:
        session.close()


def seed_school_periods():
    session = SessionLocal()
    try:
        session.execute(text("DELETE FROM school_periods"))
        session.commit()
        for sp in Config.SCHOOL_HISTORY:
            session.add(SchoolPeriod(**sp))
        session.commit()
        print(f"Seeded {len(Config.SCHOOL_HISTORY)} school periods.")
    finally:
        session.close()


def print_summary():
    session = SessionLocal()
    total = session.execute(text("SELECT COUNT(*) FROM major_records")).scalar()
    years = session.execute(text("SELECT MIN(year), MAX(year) FROM major_records")).fetchone()
    depts = session.execute(text("SELECT COUNT(DISTINCT department) FROM major_records")).scalar()
    majors = session.execute(text("SELECT COUNT(DISTINCT major_name) FROM major_records")).scalar()
    colleges = session.execute(text("SELECT COUNT(DISTINCT attribution_college) FROM major_records")).scalar()
    session.close()
    print(f"\nSummary:")
    print(f"  Total records: {total}")
    print(f"  Year range: {years[0]} - {years[1]}")
    print(f"  Unique departments: {depts}")
    print(f"  Unique majors: {majors}")
    print(f"  Unique colleges: {colleges}")


if __name__ == '__main__':
    print("Creating database...")
    create_database()
    print("Initializing tables...")
    init_db()
    print("Importing Excel data...")
    import_excel()
    print("Seeding school periods...")
    seed_school_periods()
    print_summary()
    print("\nDone!")
