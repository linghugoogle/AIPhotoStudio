class AIPhotoStudio {
    constructor() {
        this.currentAPI = 'gemini';
        this.apiKey = '';
        this.selectedPhotoType = 'id'; // 默认选中证件照
        this.selectedReference = '';
        this.uploadedImage = null;

        this.init();
    }

    init() {
        this.bindEvents();
        this.loadReferenceImages();
        this.updateUploadPlaceholder();
        this.validateForm();
    }

    bindEvents() {
        // Settings button
        document.getElementById('settingsBtn').addEventListener('click', () => {
            document.getElementById('apiModal').style.display = 'flex';
        });

        // Close modal
        document.getElementById('closeModal').addEventListener('click', () => {
            document.getElementById('apiModal').style.display = 'none';
        });

        // Click outside modal to close
        document.getElementById('apiModal').addEventListener('click', (e) => {
            if (e.target.id === 'apiModal') {
                document.getElementById('apiModal').style.display = 'none';
            }
        });

        // API Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchAPI(e.target.dataset.api);
            });
        });

        // Save API Key
        document.getElementById('saveApiKey').addEventListener('click', () => {
            this.saveAPIKey();
        });

        // Photo type selection
        document.querySelectorAll('.photo-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectPhotoType(e.currentTarget.dataset.type);
            });
        });

        // Reference image selection
        document.querySelectorAll('.reference-item').forEach((item, index) => {
            item.addEventListener('click', () => {
                this.selectReference(index);
            });
        });

        // File upload
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        uploadArea.addEventListener('click', () => fileInput.click());
        uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // Remove uploaded image
        document.getElementById('removeImage').addEventListener('click', (e) => {
            e.stopPropagation();
            this.removeUploadedImage();
        });

        // Generate button
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generatePhoto();
        });

        // Download button
        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadImage();
        });

        // Regenerate button
        document.getElementById('regenerateBtn').addEventListener('click', () => {
            this.generatePhoto();
        });

        // 移除了 promptInput 的 input 事件监听
    }

    switchAPI(api) {
        this.currentAPI = api;

        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-api="${api}"]`).classList.add('active');

        // Show/hide tutorial content based on selected API
        document.getElementById('geminiTutorial').style.display = api === 'gemini' ? 'block' : 'none';
        document.getElementById('doubaoTutorial').style.display = api === 'doubao' ? 'block' : 'none';

        // Load saved API key for this provider
        const savedKey = localStorage.getItem(`${api}_api_key`);
        if (savedKey) {
            this.apiKey = savedKey;
            document.getElementById('apiKey').value = savedKey;
        } else {
            document.getElementById('apiKey').value = '';
        }
    }

    saveAPIKey() {
        const apiKey = document.getElementById('apiKey').value.trim();
        if (!apiKey) {
            this.showNotification('请输入 API Key', 'error');
            return;
        }

        this.apiKey = apiKey;
        localStorage.setItem(`${this.currentAPI}_api_key`, apiKey);
        this.showNotification('API Key 保存成功', 'success');
        document.getElementById('apiModal').style.display = 'none';
        this.validateForm();
    }

    // 在 selectPhotoType, selectReference, handleFile 等方法中添加清除错误信息
    selectPhotoType(type) {
        this.selectedPhotoType = type;

        // Update button states
        document.querySelectorAll('.photo-type-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-type="${type}"]`).classList.add('active');

        // Load reference images for this type
        this.loadReferenceImages();
        this.validateForm();
    }

    loadReferenceImages() {
        const referenceGrid = document.getElementById('referenceImages');
        const images = this.getReferenceImages();

        referenceGrid.innerHTML = '';

        images.forEach((imagePath, index) => {
            const item = document.createElement('div');
            item.className = 'reference-item';
            item.dataset.ref = index;

            if (imagePath) {
                const img = document.createElement('img');
                img.src = imagePath;
                img.alt = `参考图${index + 1}`;
                item.appendChild(img);
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'reference-placeholder';
                placeholder.textContent = `参考图${index + 1}`;
                item.appendChild(placeholder);
            }

            item.addEventListener('click', () => {
                this.selectReference(index);
            });

            referenceGrid.appendChild(item);
        });
    }

    getReferenceImages() {
        const imageMap = {
            'id': [
                'assets/images/id_01.png',
                'assets/images/id_02.png',
                'assets/images/id_03.png'
            ],
            'professional': [
                'assets/images/career_01.png',
                'assets/images/career_02.png',
                'assets/images/career_03.png'
            ],
            'artistic': [
                'assets/images/art_01.png',
                'assets/images/art_02.png',
                'assets/images/art_03.png'
            ]
        };

        return imageMap[this.selectedPhotoType] || [null, null, null];
    }

    selectReference(refIndex) {
        this.selectedReference = refIndex;

        // Update reference selection
        document.querySelectorAll('.reference-item').forEach((item, index) => {
            item.classList.toggle('selected', index === refIndex);
        });

        // Update upload placeholder
        this.updateUploadPlaceholder();
        this.validateForm();
    }

    updateUploadPlaceholder() {
        const placeholder = document.getElementById('uploadPlaceholder');
        if (placeholder) {
            placeholder.querySelector('.reference-placeholder').textContent = '拖拽图片到此处或点击上传';
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.handleFile(file);
        }
    }

    handleFile(file) {
        if (!file.type.startsWith('image/')) {
            this.showNotification('请选择图片文件', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            this.showNotification('图片大小不能超过 5MB', 'error');
            return;
        }

        this.uploadedImage = file;

        // Show preview
        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('previewImage').src = e.target.result;
            document.getElementById('uploadedImage').style.display = 'block';
            document.querySelector('.upload-content').style.display = 'none';
        };
        reader.readAsDataURL(file);

        this.validateForm();
    }

    removeUploadedImage() {
        this.uploadedImage = null;
        document.getElementById('uploadedImage').style.display = 'none';
        document.querySelector('.upload-content').style.display = 'flex';
        document.getElementById('fileInput').value = '';
        this.validateForm();
    }

    validateForm() {
        const hasApiKey = !!this.apiKey;
        const hasPhotoType = !!this.selectedPhotoType;
        const hasUploadedImage = !!this.uploadedImage;
        // 移除对自定义要求的必填验证
        const isValid = hasApiKey && hasPhotoType && hasUploadedImage;
        document.getElementById('generateBtn').disabled = !isValid;
        return isValid; // 添加返回值
    }

    // 添加新方法来显示/隐藏错误信息
    showErrorMessage(message) {
        const errorMessage = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');
        
        if (message) {
            errorText.textContent = message;
            errorMessage.style.display = 'block';
        } else {
            errorMessage.style.display = 'none';
        }
    }

    async generatePhoto() {
        if (!this.validateForm()) {
            this.showNotification('请完成所有必填项', 'error');
            return;
        }

        // 清除之前的错误信息
        this.showErrorMessage('');

        // Show loading
        document.getElementById('resultsSection').style.display = 'block';
        document.getElementById('loadingIndicator').style.display = 'block';
        document.getElementById('resultImage').style.display = 'none';

        try {
            let result;
            if (this.currentAPI === 'gemini') {
                result = await this.generateWithGemini();
            } else {
                result = await this.generateWithDoubao();
            }

            if (result && result.success) {
                document.getElementById('generatedImage').src = result.imageUrl;
                document.getElementById('loadingIndicator').style.display = 'none';
                document.getElementById('resultImage').style.display = 'block';
                // 只显示成功，不显示具体信息
                this.showNotification('生成成功', 'success');
            } else {
                throw new Error(result?.error || '生成失败');
            }
        } catch (error) {
            console.error('Generation error:', error);
            document.getElementById('loadingIndicator').style.display = 'none';
            
            // Toast 只显示失败，不显示具体原因
            this.showNotification('生成失败', 'error');
            
            // 在生成按钮下方显示详细错误信息
            this.showErrorMessage(error.message);
        }
    }

    // 修改 showNotification 方法，简化 Toast 内容
    showNotification(message, type = 'info') {
        // 移除已存在的通知
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        // 创建消息内容
        const messageSpan = document.createElement('span');
        messageSpan.textContent = message;
        notification.appendChild(messageSpan);

        // 添加关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'notification-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.onclick = () => {
            notification.classList.add('slideOut');
            setTimeout(() => notification.remove(), 300);
        };
        notification.appendChild(closeBtn);

        document.body.appendChild(notification);

        // 简化的自动关闭时间
        let autoCloseTime = type === 'error' ? 3000 : 2000;

        // 自动关闭
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.classList.add('slideOut');
                setTimeout(() => notification.remove(), 300);
            }
        }, autoCloseTime);
    }

    async generateWithGemini() {
        try {
            // 使用 Gemini 2.5 Flash Image (Nano Banana) 进行图像编辑
            const { GoogleGenerativeAI } = await import('https://esm.run/@google/generative-ai');

            const genAI = new GoogleGenerativeAI(this.apiKey);
            // 使用 Gemini 2.5 Flash Image 模型
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

            // Convert image to base64
            const imageBase64 = await this.fileToBase64(this.uploadedImage);

            // Create prompt based on photo type and custom input
            const customPrompt = document.getElementById('promptInput').value.trim();
            const enhancedPrompt = this.enhancePrompt(this.selectedPhotoType, customPrompt);

            const imagePart = {
                inlineData: {
                    data: imageBase64.split(',')[1],
                    mimeType: this.uploadedImage.type
                }
            };

            // 使用图像编辑功能
            const prompt = `请根据以下要求编辑这张照片：${enhancedPrompt}。请保持人物的基本特征，只调整照片风格、背景和整体效果。`;

            const result = await model.generateContent([prompt, imagePart]);
            const response = await result.response;
            
            // 注意：Gemini 2.5 Flash Image 可能返回编辑后的图像
            // 这里需要根据实际 API 响应格式调整
            if (response.candidates && response.candidates[0]) {
                const candidate = response.candidates[0];
                if (candidate.content && candidate.content.parts) {
                    // 查找图像部分
                    const imagePart = candidate.content.parts.find(part => part.inlineData);
                    if (imagePart) {
                        const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
                        return {
                            success: true,
                            imageUrl: imageUrl
                        };
                    }
                }
            }

            // 如果没有返回图像，返回错误
            return {
                success: false,
                error: '未能生成图像，请检查 API 配置或尝试使用豆包 API'
            };
        } catch (error) {
            console.error('Gemini API Error:', error);
            return {
                success: false,
                error: `Gemini API 错误: ${error.message}`
            };
        }
    }

    async generateWithDoubao() {
        try {
            const imageBase64 = await this.fileToBase64(this.uploadedImage);
            const customPrompt = document.getElementById('promptInput').value.trim();
            const enhancedPrompt = this.enhancePrompt(this.selectedPhotoType, customPrompt);

            // 优化的豆包 API 请求
            const requestBody = {
                binary_data_base64: imageBase64.split(',')[1],
                prompt: enhancedPrompt,
                scale: 1.0,
                seed: Math.floor(Math.random() * 1000000),
                // 添加更多参数以提高生成质量
                num_inference_steps: 20,
                guidance_scale: 7.5,
                strength: 0.8
            };

            const response = await fetch('https://api.302.ai/v1/images/seededit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`,
                    'User-Agent': 'AIPhotoStudio/1.0'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const result = await response.json();

            if (result.data && result.data.length > 0) {
                return {
                    success: true,
                    imageUrl: result.data[0].url
                };
            } else {
                throw new Error('API 返回数据格式异常');
            }
        } catch (error) {
            console.error('Doubao API Error:', error);
            return {
                success: false,
                error: `豆包 API 错误: ${error.message}`
            };
        }
    }

    enhancePrompt(photoType, customPrompt) {
        const typePrompts = {
            'id': '生成专业证件照，背景纯色，正面拍摄，表情自然严肃，光线均匀，符合标准证件照要求',
            'professional': '生成专业职业形象照，商务风格，背景简洁，着装正式，表情自信，适合商务场合使用',
            'artistic': '生成艺术风格照片，创意构图，独特光影效果，富有艺术感，展现个人魅力'
        };

        const basePrompt = typePrompts[photoType] || typePrompts['id'];
        
        // 如果用户填写了自定义要求，则组合使用；否则只使用默认提示词
        if (customPrompt && customPrompt.trim()) {
            return `${basePrompt}。用户要求：${customPrompt.trim()}`;
        } else {
            return basePrompt;
        }
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    }

    downloadImage() {
        const img = document.getElementById('generatedImage');
        const link = document.createElement('a');
        link.download = `ai-photo-${Date.now()}.png`;
        link.href = img.src;
        link.click();
    }

    showNotification(message, type = 'info') {
        // 移除已存在的通知
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        // 创建消息内容
        const messageSpan = document.createElement('span');
        messageSpan.textContent = message;
        notification.appendChild(messageSpan);

        // 添加关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'notification-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.onclick = () => {
            notification.classList.add('slideOut');
            setTimeout(() => notification.remove(), 300);
        };
        notification.appendChild(closeBtn);

        document.body.appendChild(notification);

        // 根据消息类型设置不同的自动消失时间
        let autoCloseTime;
        switch (type) {
            case 'error':
                autoCloseTime = 8000; // 错误信息显示 8 秒
                break;
            case 'success':
                autoCloseTime = 4000; // 成功信息显示 4 秒
                break;
            default:
                autoCloseTime = 3000; // 普通信息显示 3 秒
        }

        // 自动关闭
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.classList.add('slideOut');
                setTimeout(() => notification.remove(), 300);
            }
        }, autoCloseTime);
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new AIPhotoStudio();
});