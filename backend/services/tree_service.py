"""Build tree data structure for a given year."""
from sqlalchemy import text
from backend.models.db import get_session
from backend.config import Config


def get_school_name_for_year(year):
    for sp in Config.SCHOOL_HISTORY:
        if sp['start_year'] <= year <= sp['end_year']:
            return sp['name']
    if year >= 2002:
        return '成都理工大学'
    return '成都理工大学'


def get_tree_data(year):
    session = get_session()
    try:
        rows = session.execute(
            text("SELECT major_name, major_code, department, dept_code, "
                 "attribution_college, direction, duration, school_name, notes "
                 "FROM major_records WHERE year = :year"),
            {'year': year}
        ).fetchall()

        if not rows:
            school_name = get_school_name_for_year(year)
            return {
                'school_name': school_name,
                'year': year,
                'nodes': [{'id': 'school_0', 'type': 'school', 'name': school_name}],
                'links': [],
                'stats': {'departments': 0, 'majors': 0}
            }

        school_name = rows[0].school_name or get_school_name_for_year(year)
        nodes = [{'id': 'school_0', 'type': 'school', 'name': school_name}]
        links = []
        dept_map = {}
        dept_idx = 0

        for row in rows:
            dept_name = row.department or row.attribution_college or '未知院系'
            if dept_name not in dept_map:
                dept_id = f'dept_{dept_idx}'
                dept_map[dept_name] = dept_id
                nodes.append({
                    'id': dept_id,
                    'type': 'department',
                    'name': dept_name,
                    'attribution': row.attribution_college,
                    'code': row.dept_code,
                })
                links.append({'source': 'school_0', 'target': dept_id})
                dept_idx += 1

            major_id = f'major_{row.major_name}_{dept_map[dept_name]}'
            if not any(n['id'] == major_id for n in nodes):
                nodes.append({
                    'id': major_id,
                    'type': 'major',
                    'name': row.major_name,
                    'code': row.major_code,
                    'direction': row.direction,
                    'duration': row.duration,
                    'notes': row.notes,
                })
                links.append({'source': dept_map[dept_name], 'target': major_id})

        dept_count = sum(1 for n in nodes if n['type'] == 'department')
        major_count = sum(1 for n in nodes if n['type'] == 'major')

        return {
            'school_name': school_name,
            'year': year,
            'nodes': nodes,
            'links': links,
            'stats': {'departments': dept_count, 'majors': major_count}
        }
    finally:
        session.close()


def get_years_info():
    session = get_session()
    try:
        result = session.execute(
            text("SELECT DISTINCT year FROM major_records ORDER BY year")
        ).fetchall()
        available = [r[0] for r in result]

        milestones = {}
        for sp in Config.SCHOOL_HISTORY:
            milestones[sp['start_year']] = sp['name']

        return {
            'min_year': available[0] if available else 1955,
            'max_year': available[-1] if available else 2025,
            'available_years': available,
            'milestones': milestones,
            'school_periods': Config.SCHOOL_HISTORY,
        }
    finally:
        session.close()


def get_all_schools():
    return Config.SCHOOL_HISTORY
