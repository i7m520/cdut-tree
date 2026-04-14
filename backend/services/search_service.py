"""Search service for colleges, majors, keywords."""
from sqlalchemy import text
from backend.models.db import get_session


def get_all_colleges():
    session = get_session()
    try:
        rows = session.execute(
            text("SELECT DISTINCT attribution_college FROM major_records "
                 "WHERE attribution_college IS NOT NULL ORDER BY attribution_college")
        ).fetchall()
        return [r[0] for r in rows]
    finally:
        session.close()


def get_all_majors():
    session = get_session()
    try:
        rows = session.execute(
            text("SELECT DISTINCT major_name FROM major_records "
                 "WHERE major_name IS NOT NULL ORDER BY major_name")
        ).fetchall()
        return [r[0] for r in rows]
    finally:
        session.close()


def search_keyword(keyword):
    session = get_session()
    try:
        like = f'%{keyword}%'
        results = []

        colleges = session.execute(
            text("SELECT DISTINCT attribution_college FROM major_records "
                 "WHERE attribution_college LIKE :kw"),
            {'kw': like}
        ).fetchall()
        for r in colleges:
            years = session.execute(
                text("SELECT DISTINCT year FROM major_records "
                     "WHERE attribution_college = :name ORDER BY year"),
                {'name': r[0]}
            ).fetchall()
            results.append({
                'type': 'college',
                'name': r[0],
                'years': [y[0] for y in years],
            })

        depts = session.execute(
            text("SELECT DISTINCT department FROM major_records "
                 "WHERE department LIKE :kw AND department NOT IN "
                 "(SELECT DISTINCT attribution_college FROM major_records "
                 " WHERE attribution_college IS NOT NULL)"),
            {'kw': like}
        ).fetchall()
        for r in depts:
            years = session.execute(
                text("SELECT DISTINCT year FROM major_records "
                     "WHERE department = :name ORDER BY year"),
                {'name': r[0]}
            ).fetchall()
            results.append({
                'type': 'department',
                'name': r[0],
                'years': [y[0] for y in years],
            })

        majors = session.execute(
            text("SELECT DISTINCT major_name FROM major_records "
                 "WHERE major_name LIKE :kw"),
            {'kw': like}
        ).fetchall()
        for r in majors:
            years = session.execute(
                text("SELECT DISTINCT year FROM major_records "
                     "WHERE major_name = :name ORDER BY year"),
                {'name': r[0]}
            ).fetchall()
            results.append({
                'type': 'major',
                'name': r[0],
                'years': [y[0] for y in years],
            })

        return results
    finally:
        session.close()


def search_college_detail(keyword):
    session = get_session()
    try:
        records = session.execute(
            text("SELECT year, department, major_name, major_code, direction, "
                 "duration, notes, school_name "
                 "FROM major_records WHERE attribution_college = :name ORDER BY year"),
            {'name': keyword}
        ).fetchall()

        if not records:
            return {'attribution': keyword, 'not_found': True}

        name_evolution = []
        seen_names = set()
        for r in records:
            if r.department and r.department not in seen_names:
                seen_names.add(r.department)
                name_evolution.append({
                    'name': r.department,
                    'from_year': r.year,
                    'school': r.school_name,
                })

        major_info = {}
        for r in records:
            if r.major_name not in major_info:
                major_info[r.major_name] = {
                    'name': r.major_name,
                    'code': r.major_code,
                    'start_year': r.year,
                    'end_year': r.year,
                    'direction': r.direction,
                    'duration': r.duration,
                }
            else:
                major_info[r.major_name]['end_year'] = max(
                    major_info[r.major_name]['end_year'], r.year)

        years = sorted(set(r.year for r in records))

        return {
            'attribution': keyword,
            'name_evolution': name_evolution,
            'majors': list(major_info.values()),
            'years': years,
            'start_year': years[0],
            'end_year': years[-1],
        }
    finally:
        session.close()


def search_major_detail(keyword):
    session = get_session()
    try:
        records = session.execute(
            text("SELECT year, major_name, major_code, department, "
                 "attribution_college, school_name, direction, duration, notes "
                 "FROM major_records WHERE major_name = :name ORDER BY year"),
            {'name': keyword}
        ).fetchall()

        if not records:
            return {'name': keyword, 'not_found': True}

        dept_history = []
        prev_dept = None
        for r in records:
            if r.department != prev_dept:
                dept_history.append({
                    'department': r.department,
                    'attribution': r.attribution_college,
                    'from_year': r.year,
                    'school': r.school_name,
                })
                prev_dept = r.department

        events = []
        events.append({
            'year': records[0].year,
            'type': 'created',
            'detail': f'在{records[0].department}开设',
        })

        prev_dept = records[0].department
        prev_code = records[0].major_code
        for r in records[1:]:
            if r.department != prev_dept:
                events.append({
                    'year': r.year,
                    'type': 'migration',
                    'detail': f'从 {prev_dept} 转入 {r.department}',
                })
                prev_dept = r.department
            if r.major_code and prev_code and r.major_code != prev_code:
                events.append({
                    'year': r.year,
                    'type': 'code_change',
                    'detail': f'代码: {prev_code} → {r.major_code}',
                })
                prev_code = r.major_code
            if r.notes:
                events.append({
                    'year': r.year,
                    'type': 'note',
                    'detail': r.notes,
                })

        events.sort(key=lambda e: e['year'])
        years = sorted(set(r.year for r in records))

        return {
            'name': keyword,
            'code': records[-1].major_code,
            'duration': records[-1].duration,
            'department_history': dept_history,
            'events': events,
            'years': years,
            'start_year': years[0],
            'end_year': years[-1],
        }
    finally:
        session.close()
