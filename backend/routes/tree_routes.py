from flask import Blueprint, request, jsonify
from backend.services.tree_service import get_tree_data, get_years_info, get_all_schools

tree_bp = Blueprint('tree', __name__)


@tree_bp.route('/api/tree')
def tree():
    year = request.args.get('year', 2025, type=int)
    return jsonify(get_tree_data(year))


@tree_bp.route('/api/years')
def years():
    return jsonify(get_years_info())


@tree_bp.route('/api/schools')
def schools():
    return jsonify(get_all_schools())
