// リアルタイム音声感情分析Webアプリ - フロントエンドJavaScript

class VoiceEmotionAnalyzer {
    constructor() {
        this.socket = null;
        this.chart = null;
        this.isRecording = false;
        this.startTime = null;
        this.emotionData = {
            labels: [],
            datasets: []
        };
        
        this.initializeElements();
        this.initializeSocket();
        this.initializeChart();
        this.bindEvents();
        this.setupAnimationOrder();
    }

    initializeElements() {
        // DOM要素の取得
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.statusText = document.getElementById('statusText');
        this.recordingIndicator = document.getElementById('recordingIndicator');
        
        // 感情値表示要素
        this.emotionValues = {
            neutrality: document.getElementById('neutralityValue'),
            happiness: document.getElementById('happinessValue'),
            sadness: document.getElementById('sadnessValue'),
            anger: document.getElementById('angerValue'),
            fear: document.getElementById('fearValue')
        };
        
        // 感情バー要素
        this.emotionBars = {
            neutrality: document.getElementById('neutralityBar'),
            happiness: document.getElementById('happinessBar'),
            sadness: document.getElementById('sadnessBar'),
            anger: document.getElementById('angerBar'),
            fear: document.getElementById('fearBar')
        };
        
        // 統計要素
        this.analysisTime = document.getElementById('analysisTime');
        this.dominantEmotion = document.getElementById('dominantEmotion');
        this.confidence = document.getElementById('confidence');
        
        // 通知要素
        this.notification = document.getElementById('notification');
        this.notificationMessage = document.getElementById('notificationMessage');
    }

    setupAnimationOrder() {
        // 感情カードのアニメーション順序を設定
        const emotionCards = document.querySelectorAll('.emotion-card');
        emotionCards.forEach((card, index) => {
            card.style.setProperty('--animation-order', index);
        });
    }

    initializeSocket() {
        // Socket.IO接続を初期化
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('WebSocket接続が確立されました');
            this.showNotification('サーバーに接続しました', 'success');
        });
        
        this.socket.on('disconnect', () => {
            console.log('WebSocket接続が切断されました');
            this.showNotification('サーバーとの接続が切断されました', 'error');
        });
        
        this.socket.on('emotion_update', (data) => {
            this.updateEmotionDisplay(data);
            this.updateChart(data);
            this.updateStats(data);
        });
        
        this.socket.on('status', (data) => {
            console.log('ステータス更新:', data.message);
        });
    }

    initializeChart() {
        const ctx = document.getElementById('emotionChart').getContext('2d');
        
        // Chart.jsの設定
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: '中立',
                        data: [],
                        borderColor: '#94a3b8',
                        backgroundColor: 'rgba(148, 163, 184, 0.1)',
                        tension: 0.4,
                        fill: false
                    },
                    {
                        label: '喜び',
                        data: [],
                        borderColor: '#fbbf24',
                        backgroundColor: 'rgba(251, 191, 36, 0.1)',
                        tension: 0.4,
                        fill: false
                    },
                    {
                        label: '悲しみ',
                        data: [],
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: false
                    },
                    {
                        label: '怒り',
                        data: [],
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        tension: 0.4,
                        fill: false
                    },
                    {
                        label: '恐れ',
                        data: [],
                        borderColor: '#8b5cf6',
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        tension: 0.4,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                size: 12,
                                family: 'Inter'
                            }
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#4facfe',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: '時間 (秒)',
                            font: {
                                family: 'Inter',
                                size: 12
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: '感情確率 (%)',
                            font: {
                                family: 'Inter',
                                size: 12
                            }
                        },
                        min: 0,
                        max: 100,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                },
                animation: {
                    duration: 300
                }
            }
        });
    }

    bindEvents() {
        // 録音開始ボタン
        this.startBtn.addEventListener('click', () => {
            this.startRecording();
        });
        
        // 録音停止ボタン
        this.stopBtn.addEventListener('click', () => {
            this.stopRecording();
        });
        
        // 通知閉じるボタン
        const closeBtn = document.querySelector('.notification-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hideNotification();
            });
        }
        
        // キーボードショートカット
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.isRecording) {
                e.preventDefault();
                this.startRecording();
            } else if (e.code === 'Escape' && this.isRecording) {
                this.stopRecording();
            }
        });
    }

    async startRecording() {
        try {
            this.startBtn.disabled = true;
            this.startBtn.classList.add('loading');
            
            const response = await fetch('/api/start_recording', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            
            if (data.status === 'success') {
                this.isRecording = true;
                this.startTime = Date.now();
                this.updateUI();
                this.showNotification('録音を開始しました', 'success');
                this.resetChart();
            } else {
                this.showNotification(data.message, 'error');
            }
        } catch (error) {
            console.error('録音開始エラー:', error);
            this.showNotification('録音開始に失敗しました', 'error');
        } finally {
            this.startBtn.disabled = false;
            this.startBtn.classList.remove('loading');
        }
    }

    async stopRecording() {
        try {
            this.stopBtn.disabled = true;
            this.stopBtn.classList.add('loading');
            
            const response = await fetch('/api/stop_recording', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            
            if (data.status === 'success') {
                this.isRecording = false;
                this.updateUI();
                this.showNotification('録音を停止しました', 'success');
            } else {
                this.showNotification(data.message, 'error');
            }
        } catch (error) {
            console.error('録音停止エラー:', error);
            this.showNotification('録音停止に失敗しました', 'error');
        } finally {
            this.stopBtn.disabled = false;
            this.stopBtn.classList.remove('loading');
        }
    }

    updateUI() {
        // ボタンの状態を更新
        this.startBtn.disabled = this.isRecording;
        this.stopBtn.disabled = !this.isRecording;
        
        // ステータス表示を更新
        if (this.isRecording) {
            this.statusText.textContent = '録音中...';
            this.recordingIndicator.classList.add('recording');
        } else {
            this.statusText.textContent = '待機中';
            this.recordingIndicator.classList.remove('recording');
        }
    }

    updateEmotionDisplay(data) {
        // 感情値を更新
        Object.keys(this.emotionValues).forEach(emotion => {
            if (data[emotion] !== undefined) {
                this.emotionValues[emotion].textContent = data[emotion];
                
                // 感情バーを更新
                const bar = this.emotionBars[emotion];
                if (bar) {
                    bar.style.width = `${data[emotion]}%`;
                }
                
                // アクティブ状態を更新
                const card = document.querySelector(`[data-emotion="${emotion}"]`);
                if (card) {
                    card.classList.toggle('active', data[emotion] > 30);
                }
            }
        });
    }

    updateChart(data) {
        if (!this.chart) return;
        
        const currentTime = this.startTime ? (Date.now() - this.startTime) / 1000 : 0;
        
        // データを追加（最大50ポイントまで）
        const maxDataPoints = 50;
        
        this.chart.data.labels.push(currentTime.toFixed(1));
        this.chart.data.datasets[0].data.push(data.neutrality);
        this.chart.data.datasets[1].data.push(data.happiness);
        this.chart.data.datasets[2].data.push(data.sadness);
        this.chart.data.datasets[3].data.push(data.anger);
        this.chart.data.datasets[4].data.push(data.fear);
        
        // データポイントが多すぎる場合は古いデータを削除
        if (this.chart.data.labels.length > maxDataPoints) {
            this.chart.data.labels.shift();
            this.chart.data.datasets.forEach(dataset => {
                dataset.data.shift();
            });
        }
        
        this.chart.update('none');
    }

    updateStats(data) {
        // 分析時間を更新
        if (this.startTime) {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            this.analysisTime.textContent = `${elapsed}秒`;
        }
        
        // 主要感情を特定
        const emotions = [
            { name: '中立', value: data.neutrality },
            { name: '喜び', value: data.happiness },
            { name: '悲しみ', value: data.sadness },
            { name: '怒り', value: data.anger },
            { name: '恐れ', value: data.fear }
        ];
        
        const dominant = emotions.reduce((max, current) => 
            current.value > max.value ? current : max
        );
        
        this.dominantEmotion.textContent = dominant.name;
        
        // 信頼度を計算（最高値の感情の確率）
        this.confidence.textContent = `${dominant.value}%`;
    }

    resetChart() {
        if (!this.chart) return;
        
        this.chart.data.labels = [];
        this.chart.data.datasets.forEach(dataset => {
            dataset.data = [];
        });
        this.chart.update();
    }

    showNotification(message, type = 'info') {
        this.notificationMessage.textContent = message;
        this.notification.className = `notification show ${type}`;
        
        // 3秒後に自動で非表示
        setTimeout(() => {
            this.hideNotification();
        }, 3000);
    }

    hideNotification() {
        this.notification.classList.remove('show');
    }

    // 定期的な統計更新
    startStatsUpdate() {
        setInterval(() => {
            if (this.isRecording && this.startTime) {
                const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
                this.analysisTime.textContent = `${elapsed}秒`;
            }
        }, 1000);
    }
}

// アプリケーション初期化
document.addEventListener('DOMContentLoaded', () => {
    console.log('リアルタイム音声感情分析アプリを初期化中...');
    
    const app = new VoiceEmotionAnalyzer();
    app.startStatsUpdate();
    
    // グローバル変数として保存（デバッグ用）
    window.voiceEmotionApp = app;
    
    console.log('アプリケーションの初期化が完了しました');
});

// エラーハンドリング
window.addEventListener('error', (event) => {
    console.error('アプリケーションエラー:', event.error);
});

// ページ離脱時の処理
window.addEventListener('beforeunload', () => {
    if (window.voiceEmotionApp && window.voiceEmotionApp.isRecording) {
        window.voiceEmotionApp.stopRecording();
    }
}); 