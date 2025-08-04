import os
import sys
import platform
import struct
import numpy as np
import pyaudio
import time
import json
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import threading
import queue

# OpenVokaturiライブラリのパスを追加
sys.path.append("OpenVokaturi-4-0/api")
import Vokaturi

app = Flask(__name__)
app.config['SECRET_KEY'] = 'voice_emotion_analysis_secret_key'
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# 音声処理用のグローバル変数
audio_queue = queue.Queue()
is_recording = False
voice_analyzer = None
audio_stream = None
pyaudio_instance = None

def load_vokaturi_library():
    """OpenVokaturiライブラリをロードする"""
    print("OpenVokaturiライブラリをロード中...")
    
    if platform.system() == "Darwin":
        assert struct.calcsize("P") == 8
        Vokaturi.load("OpenVokaturi-4-0/lib/open/macos/OpenVokaturi-4-0-mac.dylib")
    elif platform.system() == "Windows" or platform.system() == "CYGWIN_NT-10.0-19044":
        if struct.calcsize("P") == 4:
            Vokaturi.load("OpenVokaturi-4-0/lib/open/win/OpenVokaturi-4-0-win32.dll")
        else:
            assert struct.calcsize("P") == 8
            Vokaturi.load("OpenVokaturi-4-0/lib/open/win/OpenVokaturi-4-0-win64.dll")
    elif platform.system() == "Linux":
        assert struct.calcsize("P") == 8
        Vokaturi.load("OpenVokaturi-4-0/lib/open/linux/OpenVokaturi-4-0-linux.so")
    
    print(f"分析エンジン: {Vokaturi.versionAndLicense()}")

def initialize_voice_analyzer():
    """音声分析器を初期化する"""
    global voice_analyzer
    
    sample_rate = 44100
    buffer_duration = 3  # 3秒のバッファ
    buffer_length = sample_rate * buffer_duration
    
    voice_analyzer = Vokaturi.Voice(
        sample_rate,
        buffer_length,
        True  # マルチスレッド対応
    )
    
    print("音声分析器を初期化しました")

def audio_callback(in_data, frame_count, time_info, flag):
    """音声データのコールバック関数"""
    if is_recording:
        audio_data = np.frombuffer(in_data, dtype=np.float32)
        audio_queue.put(audio_data)
    return (in_data, pyaudio.paContinue)

def process_audio():
    """音声データを処理して感情分析を実行する"""
    global is_recording, voice_analyzer
    
    c_buffer = Vokaturi.float32array(1024)
    
    while is_recording:
        try:
            # キューから音声データを取得
            audio_data = audio_queue.get(timeout=0.1)
            
            # バッファサイズに合わせてデータを調整
            frame_count = min(len(audio_data), 1024)
            c_buffer[0:frame_count] = audio_data[:frame_count]
            
            # 音声分析器にデータを送信
            voice_analyzer.fill_float32array(frame_count, c_buffer)
            
            # 感情分析を実行
            quality = Vokaturi.Quality()
            emotion_probabilities = Vokaturi.EmotionProbabilities()
            voice_analyzer.extract(quality, emotion_probabilities)
            
            if quality.valid:
                # 感情確率を計算
                emotions = {
                    'neutrality': round(emotion_probabilities.neutrality * 100, 1),
                    'happiness': round(emotion_probabilities.happiness * 100, 1),
                    'sadness': round(emotion_probabilities.sadness * 100, 1),
                    'anger': round(emotion_probabilities.anger * 100, 1),
                    'fear': round(emotion_probabilities.fear * 100, 1),
                    'timestamp': time.time()
                }
                
                # WebSocketでクライアントに送信
                socketio.emit('emotion_update', emotions)
                
        except queue.Empty:
            continue
        except Exception as e:
            print(f"音声処理エラー: {e}")
            continue

@app.route('/')
def index():
    """メインページを表示"""
    return render_template('index.html')

@app.route('/api/start_recording', methods=['POST'])
def start_recording():
    """録音を開始する"""
    global is_recording, audio_stream, pyaudio_instance
    
    try:
        if is_recording:
            return jsonify({'status': 'error', 'message': '既に録音中です'})
        
        # PyAudioを初期化
        pyaudio_instance = pyaudio.PyAudio()
        
        # 音声ストリームを開始
        audio_stream = pyaudio_instance.open(
            rate=44100,
            channels=1,
            format=pyaudio.paFloat32,
            input=True,
            output=False,
            start=True,
            stream_callback=audio_callback
        )
        
        is_recording = True
        
        # 音声処理スレッドを開始
        audio_thread = threading.Thread(target=process_audio)
        audio_thread.daemon = True
        audio_thread.start()
        
        return jsonify({'status': 'success', 'message': '録音を開始しました'})
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': f'録音開始エラー: {str(e)}'})

@app.route('/api/stop_recording', methods=['POST'])
def stop_recording():
    """録音を停止する"""
    global is_recording, audio_stream, pyaudio_instance
    
    try:
        is_recording = False
        
        if audio_stream:
            audio_stream.stop_stream()
            audio_stream.close()
            audio_stream = None
        
        if pyaudio_instance:
            pyaudio_instance.terminate()
            pyaudio_instance = None
        
        return jsonify({'status': 'success', 'message': '録音を停止しました'})
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': f'録音停止エラー: {str(e)}'})

@app.route('/api/status')
def get_status():
    """現在の録音状態を取得"""
    return jsonify({
        'is_recording': is_recording,
        'analyzer_ready': voice_analyzer is not None
    })

@socketio.on('connect')
def handle_connect():
    """WebSocket接続時の処理"""
    print('クライアントが接続しました')
    emit('status', {'message': '接続しました'})

@socketio.on('disconnect')
def handle_disconnect():
    """WebSocket切断時の処理"""
    print('クライアントが切断しました')

if __name__ == '__main__':
    try:
        # OpenVokaturiライブラリをロード
        load_vokaturi_library()
        
        # 音声分析器を初期化
        initialize_voice_analyzer()
        
        print("リアルタイム音声感情分析Webアプリを起動中...")
        print("ブラウザで http://localhost:5000 にアクセスしてください")
        
        # Flaskアプリを起動
        socketio.run(app, host='0.0.0.0', port=5000, debug=True)
        
    except Exception as e:
        print(f"アプリケーション起動エラー: {e}")
        sys.exit(1) 