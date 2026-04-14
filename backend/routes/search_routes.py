from flask import Blueprint, request, jsonify
from backend.services.search_service import (
    get_all_colleges, get_all_majors, search_keyword,
    search_college_detail, search_major_detail
)

search_bp = Blueprint('search', __name__)


@search_bp.route('/api/colleges')
def colleges():
    return jsonify(get_all_colleges())


@search_bp.route('/api/majors')
def majors():
    return jsonify(get_all_majors())


@search_bp.route('/api/search')
def search():
    keyword = request.args.get('keyword', '')
    if not keyword:
        return jsonify([])
    return jsonify(search_keyword(keyword))


@search_bp.route('/api/search/college')
def college_detail():
    keyword = request.args.get('keyword', '')
    if not keyword:
        return jsonify({'error': 'keyword parameter required'}), 400
    return jsonify(search_college_detail(keyword))


@search_bp.route('/api/search/major')
def major_detail():
    keyword = request.args.get('keyword', '')
    if not keyword:
        return jsonify({'error': 'keyword parameter required'}), 400
    return jsonify(search_major_detail(keyword))
