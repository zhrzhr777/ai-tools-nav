let categories = [];
let tools = [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let selectedCategory = null;

async function init() {
    await loadData();
    setupEventListeners();
}

async function loadData() {
    try {
        const response = await fetch('data.json');
        const data = await response.json();
        categories = data.categories;
        tools = data.tools;
        renderCategories();
        populateCategoryFilter();
        renderTools();
        renderDocuments(data.documents);
        if (data.ads && data.ads.length > 0) {
            renderAd(data.ads[0]);
        }
    } catch (error) {
        console.error('加载数据失败:', error);
    }
}

function renderAd(ad) {
    if (ad.is_active) {
        document.getElementById('topAdText').textContent = '🎁 ' + ad.description;
        const link = document.getElementById('topAdLink');
        if (ad.link_url && ad.link_url !== '#') {
            link.href = ad.link_url;
            link.target = '_blank';
        }
    }
}

function renderCategories() {
    const container = document.getElementById('categories');
    container.innerHTML = `
        <div class="category-tag ${!selectedCategory ? 'active' : ''}" data-id="">全部</div>
        ${categories.map(cat => `
            <div class="category-tag ${selectedCategory == cat.id ? 'active' : ''}" data-id="${cat.id}">
                ${cat.icon} ${cat.name}
            </div>
        `).join('')}
    `;
    container.querySelectorAll('.category-tag').forEach(tag => {
        tag.addEventListener('click', () => {
            selectedCategory = tag.dataset.id || null;
            renderCategories();
            renderTools();
        });
    });
}

function populateCategoryFilter() {
    const select = document.getElementById('categoryFilter');
    select.innerHTML = '<option value="">全部分类</option>' +
        categories.map(cat => `<option value="${cat.id}">${cat.icon} ${cat.name}</option>`).join('');
}

function filterTools() {
    let filtered = [...tools];
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const isAIFilter = document.getElementById('aiFilter').checked;
    if (selectedCategory) filtered = filtered.filter(t => t.category_id == selectedCategory);
    if (searchTerm) filtered = filtered.filter(t => t.name.toLowerCase().includes(searchTerm) || (t.description && t.description.toLowerCase().includes(searchTerm)) || (t.tags && t.tags.toLowerCase().includes(searchTerm)));
    if (isAIFilter) filtered = filtered.filter(t => t.is_ai_tool);
    return filtered;
}

function renderTools() {
    const grid = document.getElementById('toolsGrid');
    const filtered = filterTools();
    if (filtered.length === 0) {
        grid.innerHTML = '<p style="text-align:center;color:white;font-size:18px;grid-column:1/-1;">没有找到匹配的工具</p>';
        return;
    }
    grid.innerHTML = filtered.map(tool => {
        const isFavorited = favorites.includes(tool.id);
        return `
        <div class="tool-card" onclick="window.open('${tool.url}', '_blank')">
            <button class="favorite-btn ${isFavorited ? 'active' : ''}" onclick="toggleFavorite(${tool.id}, event)">
                ${isFavorited ? '⭐' : '☆'}
            </button>
            <div class="tool-icon">${tool.icon || '🔧'}</div>
            <h3>${tool.name}</h3>
            <p>${tool.description || '暂无描述'}</p>
            <div class="tool-tags">
                ${tool.is_ai_tool ? '<span class="tag ai-tag">🤖 AI工具</span>' : ''}
                ${(tool.tags || '').split(',').filter(t => t).map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
            <div class="tool-meta">
                <span>👁️ ${tool.views} 次访问</span>
            </div>
        </div>
    `}).join('');
}

function renderFavorites() {
    const grid = document.getElementById('favoritesGrid');
    const favoriteTools = tools.filter(t => favorites.includes(t.id));
    if (favoriteTools.length === 0) {
        grid.innerHTML = '<p style="text-align:center;color:white;width:100%;">暂无收藏的工具</p>';
        return;
    }
    grid.innerHTML = favoriteTools.map(tool => `
        <div class="tool-card" onclick="window.open('${tool.url}', '_blank')">
            <button class="favorite-btn active" onclick="toggleFavorite(${tool.id}, event)">⭐</button>
            <div class="tool-icon">${tool.icon || '🔧'}</div>
            <h3>${tool.name}</h3>
            <p>${tool.description || '暂无描述'}</p>
            <div class="tool-tags">
                ${tool.is_ai_tool ? '<span class="tag ai-tag">🤖 AI工具</span>' : ''}
                ${(tool.tags || '').split(',').filter(t => t).map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
            <div class="tool-meta">
                <span>👁️ ${tool.views} 次访问</span>
            </div>
        </div>
    `).join('');
}

function toggleFavorite(id, event) {
    event.stopPropagation();
    const index = favorites.indexOf(id);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(id);
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    renderTools();
    renderFavorites();
}

function renderDocuments(documents) {
    const container = document.getElementById('documentsList');
    if (!documents || documents.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:white;">暂无资源</p>';
        return;
    }
    container.innerHTML = documents.map(doc => `
        <div class="document-item">
            <div class="document-info">
                <h3>📄 ${doc.title}</h3>
                <p>${doc.description || ''} · ${doc.file_type} · ${doc.file_size}</p>
            </div>
            <button class="download-btn" onclick="alert('资源下载功能即将上线！')">
                📥 下载 (${doc.downloads})
            </button>
        </div>
    `).join('');
}

function setupEventListeners() {
    document.querySelectorAll('nav a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            showSection(section);
            if (section === 'favorites') renderFavorites();
            document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
            link.classList.add('active');
        });
    });
    document.getElementById('searchBtn').addEventListener('click', renderTools);
    document.getElementById('searchInput').addEventListener('keypress', (e) => { if (e.key === 'Enter') renderTools(); });
    document.getElementById('searchInput').addEventListener('input', renderTools);
    document.getElementById('categoryFilter').addEventListener('change', (e) => {
        selectedCategory = e.target.value || null;
        renderCategories();
        renderTools();
    });
    document.getElementById('aiFilter').addEventListener('change', renderTools);
}

function showSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(`${section}-section`).classList.add('active');
}

init();
