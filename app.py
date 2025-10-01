from flask import Flask, request, jsonify, render_template # render_template is important now
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import json
import random
import os

from game_logic import generate_grid_and_words, get_fallback_hint
from ai_integration import OracleAI

# MODIFIED: Tell Flask where to find the template and static files
app = Flask(__name__, template_folder='templates', static_folder='static')

# This CORS setup is robust and correct for this single-server setup.
CORS(app, resources={r"/api/*": {"origins": "*"}})

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///game.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --- Player Model remains the same ---
class Player(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    diamonds = db.Column(db.Integer, nullable=False, default=25)
    riddle_hint_progress = db.Column(db.Text, nullable=False, default='{}')

# Initialize database
try:
    with app.app_context():
        db.create_all()
        print("Database initialized successfully")
except Exception as e:
    print(f"Database initialization error: {e}")

oracle_ai = OracleAI()

# --- API ROUTES remain the same ---

@app.route('/api/health')
def health_check():
    return jsonify({'status': 'healthy'}), 200

@app.route('/api/player', methods=['POST'])
def create_player():
    try:
        data = request.json
        username = data['username']
        player = Player.query.filter_by(username=username).first()
        if not player:
            player = Player(username=username)
            db.session.add(player)
            db.session.commit()
        return jsonify({
            'playerId': player.id,
            'username': player.username,
            'diamonds': player.diamonds,
            'riddleHintProgress': json.loads(player.riddle_hint_progress)
        })
    except Exception as e:
        print(f"Error in create_player: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/game/start', methods=['POST'])
def start_game():
    data = request.json
    difficulty = data['difficulty']
    sizes = {'easy': 10, 'medium': 12, 'hard': 15}
    counts = {'easy': 6, 'medium': 9, 'hard': 12}
    size = sizes[difficulty]
    count = counts[difficulty]
    grid, riddles, positions = generate_grid_and_words(size, count)
    return jsonify({
        'grid': grid,
        'riddles': riddles,
        'gridSize': size,
        'placedPositions': positions
    })

@app.route('/api/hint', methods=['POST'])
def get_hint():
    data = request.json
    player_id = data['playerId']
    riddle_text = data['riddle']
    answer = data.get('answer', '')
    player = Player.query.get(player_id)
    if not player or player.diamonds < 5:
        return jsonify({'error': 'Not enough diamonds'}), 403
    
    hint_progress = json.loads(player.riddle_hint_progress)
    current_hint_level = hint_progress.get(answer.upper(), 0)
    player.diamonds -= 5
    
    ai_hint = oracle_ai.generate_mystical_hint(riddle_text, answer, current_hint_level)
    
    hint_progress[answer.upper()] = current_hint_level + 1
    player.riddle_hint_progress = json.dumps(hint_progress)
    db.session.commit()
    
    return jsonify({
        'hint': ai_hint,
        'newDiamondBalance': player.diamonds,
        'updatedRiddleHintProgress': hint_progress
    })

@app.route('/api/complete', methods=['POST'])
def complete_game():
    data = request.json
    player_id = data['playerId']
    player = Player.query.get(player_id)
    if not player:
        return jsonify({'error': 'Player not found'}), 404
    player.diamonds += 50
    player.riddle_hint_progress = '{}' 
    db.session.commit()
    return jsonify({
        'message': 'Congratulations!',
        'newDiamondBalance': player.diamonds
    })


# --- NEW FRONTEND ROUTE ---
# This single route will now serve your game's main page.
@app.route('/')
def index():
    return render_template('index.html')

# REMOVED the old static file route, as Flask now handles it automatically.

if __name__ == '__main__':
    print("\n" + "="*50)
    print("🎮 TREASURE HUNT GAME SERVER")
    print("="*50)
    print("🌐 Game URL: http://localhost:5000")
    print("🌐 Alternative: http://127.0.0.1:5000")
    print("🛑 Press CTRL+C to stop")
    print("="*50 + "\n")
    
    app.run(host='0.0.0.0', port=5000, debug=True)