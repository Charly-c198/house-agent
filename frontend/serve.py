import argparse
import requests
from flask import Flask, request, Response, send_from_directory, jsonify

app = Flask(__name__, static_folder='static', static_url_path='/static')

LANGGRAPH_URL = 'http://localhost:2024'


@app.route('/')
def index():
    return send_from_directory('static', 'index.html')


@app.route('/api/threads', methods=['POST'])
def create_thread():
    resp = requests.post(
        f'{LANGGRAPH_URL}/threads',
        json=request.get_json(silent=True) or {},
        headers={'Content-Type': 'application/json'},
    )
    return Response(resp.content, status=resp.status_code, content_type='application/json')


@app.route('/api/threads/<thread_id>/state', methods=['GET'])
def get_thread_state(thread_id):
    resp = requests.get(f'{LANGGRAPH_URL}/threads/{thread_id}/state')
    return Response(resp.content, status=resp.status_code, content_type='application/json')


@app.route('/api/threads/<thread_id>/runs/stream', methods=['POST'])
def stream_run(thread_id):
    body = request.get_data()
    resp = requests.post(
        f'{LANGGRAPH_URL}/threads/{thread_id}/runs/stream',
        data=body,
        headers={'Content-Type': 'application/json'},
        stream=True,
    )

    def generate():
        try:
            for line in resp.iter_lines():
                if line:
                    yield line + b'\n'
                else:
                    yield b'\n'
        finally:
            resp.close()

    return Response(
        generate(),
        status=resp.status_code,
        content_type='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'X-Accel-Buffering': 'no',
        },
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='House Agent Frontend Server')
    parser.add_argument('--port', type=int, default=8080, help='Server port (default: 8080)')
    parser.add_argument('--langgraph-url', default='http://localhost:2024', help='LangGraph server URL')
    args = parser.parse_args()

    LANGGRAPH_URL = args.langgraph_url
    print(f'House Agent Frontend Server')
    print(f'  Frontend:    http://localhost:{args.port}')
    print(f'  LangGraph:   {LANGGRAPH_URL}')
    print(f'  Open http://localhost:{args.port} in your browser')
    app.run(host='0.0.0.0', port=args.port, debug=False)
