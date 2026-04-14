"""Node detail and evolution queries."""
from sqlalchemy import text
from backend.models.db import get_session
from backend.config import Config


def get_node_detail(name, year, node_type=None):
    if node_type == 'school' or name in [sp['name'] for sp in Config.SCHOOL_HISTORY]:
        return _get_school_detail(name, year)

    session = get_session()
    try:
        dept_check = session.execute(
            text("SELECT COUNT(*) FROM major_records WHERE department = :name"),
            {'name': name}
        ).scalar()
        if dept_check > 0:
            return _get_department_detail(name, year)

        return _get_major_detail(name, year)
    finally:
        session.close()


def _get_school_detail(name, year):
    session = get_session()
    try:
        periods = Config.SCHOOL_HISTORY
        year_stats = session.execute(
            text("SELECT year, COUNT(DISTINCT department) as dept_count, "
                 "COUNT(DISTINCT major_name) as major_count "
                 "FROM major_records GROUP BY year ORDER BY year")
        ).fetchall()

        stats_list = [{'year': r[0], 'departments': r[1], 'majors': r[2]} for r in year_stats]

        current_year_data = session.execute(
            text("SELECT COUNT(DISTINCT department) as d, COUNT(DISTINCT major_name) as m "
                 "FROM major_records WHERE year = :year"),
            {'year': year}
        ).fetchone()

        return {
            'type': 'school',
            'name': name,
            'year': year,
            'periods': periods,
            'year_stats': stats_list,
            'current_departments': current_year_data[0] if current_year_data else 0,
            'current_majors': current_year_data[1] if current_year_data else 0,
        }
    finally:
        session.close()


def _get_department_detail(name, year):
    session = get_session()
    try:
        records = session.execute(
            text("SELECT year, major_name, major_code, school_name, department, "
                 "attribution_college, direction, duration, notes "
                 "FROM major_records WHERE department = :name ORDER BY year"),
            {'name': name}
        ).fetchall()

        years_active = sorted(set(r.year for r in records))
        majors_in_year = [
            {'name': r.major_name, 'code': r.major_code, 'direction': r.direction,
             'duration': r.duration, 'notes': r.notes}
            for r in records if r.year == year
        ]

        attribution = records[0].attribution_college if records else None

        all_attrs = session.execute(
            text("SELECT DISTINCT department, year FROM major_records "
                 "WHERE attribution_college = :attr ORDER BY year"),
            {'attr': attribution}
        ).fetchall() if attribution else []

        name_evolution = []
        seen = set()
        for r in all_attrs:
            if r.department not in seen:
                seen.add(r.department)
                name_evolution.append({'name': r.department, 'from_year': r.year})

        all_majors = session.execute(
            text("SELECT DISTINCT major_name, MIN(year) as start_y, MAX(year) as end_y "
                 "FROM major_records WHERE department = :name "
                 "GROUP BY major_name ORDER BY start_y"),
            {'name': name}
        ).fetchall()

        major_history = [
            {'name': r[0], 'start_year': r[1], 'end_year': r[2]}
            for r in all_majors
        ]

        return {
            'type': 'department',
            'name': name,
            'year': year,
            'attribution': attribution,
            'years_active': years_active,
            'start_year': years_active[0] if years_active else None,
            'end_year': years_active[-1] if years_active else None,
            'majors_in_year': majors_in_year,
            'name_evolution': name_evolution,
            'major_history': major_history,
        }
    finally:
        session.close()


def _get_major_detail(name, year):
    session = get_session()
    try:
        records = session.execute(
            text("SELECT year, major_name, major_code, school_name, department, "
                 "attribution_college, direction, duration, notes "
                 "FROM major_records WHERE major_name = :name ORDER BY year"),
            {'name': name}
        ).fetchall()

        if not records:
            return {'type': 'major', 'name': name, 'year': year, 'not_found': True}

        years_active = sorted(set(r.year for r in records))
        dept_history = []
        prev_dept = None
        for r in sorted(records, key=lambda x: x.year):
            if r.department != prev_dept:
                dept_history.append({
                    'department': r.department,
                    'from_year': r.year,
                    'school_name': r.school_name,
                })
                prev_dept = r.department

        events = []
        events.append({
            'year': years_active[0],
            'event': '开设',
            'detail': f'在{records[0].department}开设'
        })

        prev_code = None
        for r in sorted(records, key=lambda x: x.year):
            if prev_code and r.major_code and r.major_code != prev_code:
                events.append({
                    'year': r.year,
                    'event': '代码变更',
                    'detail': f'{prev_code} → {r.major_code}'
                })
            prev_code = r.major_code

        prev_dept = records[0].department
        for r in sorted(records, key=lambda x: x.year):
            if r.department != prev_dept:
                events.append({
                    'year': r.year,
                    'event': '转入',
                    'detail': f'从{prev_dept}转入{r.department}'
                })
                prev_dept = r.department

            if r.notes:
                events.append({
                    'year': r.year,
                    'event': '备注',
                    'detail': r.notes
                })

        events.sort(key=lambda e: e['year'])

        current = next((r for r in records if r.year == year), records[-1])

        return {
            'type': 'major',
            'name': name,
            'year': year,
            'code': current.major_code,
            'duration': current.duration,
            'direction': current.direction,
            'department': current.department,
            'attribution': current.attribution_college,
            'years_active': years_active,
            'start_year': years_active[0],
            'end_year': years_active[-1],
            'dept_history': dept_history,
            'events': events,
        }
    finally:
        session.close()
