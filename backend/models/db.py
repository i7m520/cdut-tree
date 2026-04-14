from sqlalchemy import create_engine, Column, Integer, SmallInteger, String, Text, DateTime
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.config import Config

engine = create_engine(Config.SQLALCHEMY_DATABASE_URI, pool_recycle=3600, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()


class SchoolPeriod(Base):
    __tablename__ = 'school_periods'
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    start_year = Column(SmallInteger, nullable=False)
    end_year = Column(SmallInteger, nullable=False)
    sort_order = Column(SmallInteger, nullable=False)


class MajorRecord(Base):
    __tablename__ = 'major_records'
    id = Column(Integer, primary_key=True, autoincrement=True)
    major_name = Column(String(200))
    major_code = Column(String(50))
    year = Column(SmallInteger, nullable=False, index=True)
    duration = Column(String(20))
    school_name = Column(String(100))
    department = Column(String(200))
    dept_abbrev = Column(String(50))
    dept_code = Column(String(50))
    attribution_college = Column(String(200))
    direction = Column(String(200))
    notes = Column(Text)
    evidence = Column(Text)
    attribution_dept = Column(String(200))
    end_year_date = Column(String(50))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    creator = Column(String(100))
    record_id = Column(String(100))


def init_db():
    Base.metadata.create_all(engine)


def get_session():
    return SessionLocal()
