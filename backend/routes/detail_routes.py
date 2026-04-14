from flask import Blueprint, request, jsonify
from backend.services.detail_service import get_node_detail

detail_bp = Blueprint('detail', __name__)


@detail_bp.route('/api/detail')
def detail():
    name = request.args.get('name', '')
    year = request.args.get('year', 2025, type=int)
    node_type = request.args.get('type', None)
    if not name:
        return jsonify({'error': 'name parameter required'}), 400
    return jsonify(get_node_detail(name, year, node_type))
