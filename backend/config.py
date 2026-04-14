import os

class Config:
    MYSQL_HOST = os.environ.get('MYSQL_HOST', 'localhost')
    MYSQL_PORT = int(os.environ.get('MYSQL_PORT', 3306))
    MYSQL_USER = os.environ.get('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.environ.get('MYSQL_PASSWORD', '123456')
    MYSQL_DB = os.environ.get('MYSQL_DB', 'cdut_evolution')
    SQLALCHEMY_DATABASE_URI = (
        f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}"
        f"@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}?charset=utf8mb4"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    EXCEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', '本科专业发展-导出数据.xlsx')

    SCHOOL_HISTORY = [
        {'name': '北京地质学院', 'start_year': 1955, 'end_year': 1955, 'sort_order': 1},
        {'name': '成都地质勘探学院', 'start_year': 1956, 'end_year': 1958, 'sort_order': 2},
        {'name': '成都地质学院', 'start_year': 1959, 'end_year': 1992, 'sort_order': 3},
        {'name': '成都理工学院', 'start_year': 1993, 'end_year': 2001, 'sort_order': 4},
        {'name': '成都理工大学', 'start_year': 2002, 'end_year': 2025, 'sort_order': 5},
    ]
