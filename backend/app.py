"""Flask application entry point."""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from flask import Flask
from flask_cors import CORS
from backend.routes.tree_routes import tree_bp
from backend.routes.detail_routes import detail_bp
from backend.routes.search_routes import search_bp


def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    app.register_blueprint(tree_bp)
    app.register_blueprint(detail_bp)
    app.register_blueprint(search_bp)
    return app


if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=5000, debug=True)
