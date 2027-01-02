document.addEventListener('DOMContentLoaded', () => {
  const postListEl = document.getElementById('post-list');
  const postContentViewEl = document.getElementById('post-content-view');
  const postCountEl = document.getElementById('post-count');
  const hardwareTierSelect = document.getElementById('hardware-tier-select');
  const hudStatusEl = document.getElementById('hud-status');
  const tutorStatusDesc = document.getElementById('tutor-status-desc');
  const chatHistoryEl = document.getElementById('chat-history');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');

  const AUDIT_LABELS = {
    APPROVED: '원문 근거 확인됨',
    FLAGGED_WITH_WARNING: '근거 확인 어려움',
    UNVERIFIED: '검증 안 됨'
  };

  let postsData = [];

  // 1. Initial Data Fetching
  async function loadPlatformState() {
    try {
      // Fetch Posts
      const postsRes = await fetch('/api/posts');
      if (postsRes.ok) {
        postsData = await postsRes.json();
        renderPostTabs(postsData);
      }

      // Fetch System Info
      const healthRes = await fetch('/api/health');
      if (healthRes.ok) {
        const data = await healthRes.json();
        if (data.current_hardware_tier) {
          hardwareTierSelect.value = data.current_hardware_tier;
          updateTutorTierDesc(data.model_spec);
        }
      }
    } catch (err) {
      console.warn("Backend connecting...", err);
    }
  }

  function renderPostTabs(posts) {
    postListEl.innerHTML = '';
    postCountEl.textContent = `${posts.length}개 포스팅 로드됨`;

    posts.forEach((post, index) => {
      const btn = document.createElement('button');
      btn.className = `post-tab-btn ${index === 0 ? 'active' : ''}`;
      btn.textContent = post.title;
      btn.addEventListener('click', () => {
        document.querySelectorAll('.post-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        displayPostContent(post);
      });
      postListEl.appendChild(btn);
    });

    if (posts.length > 0) {
      displayPostContent(posts[0]);
    }
  }

  function displayPostContent(post) {
    postContentViewEl.textContent = post.content;
  }

  function updateTutorTierDesc(spec) {
    tutorStatusDesc.textContent = `현재 구동: ${spec.tier} [${spec.model_name}] (${spec.target_hardware})`;
  }

  // 2. Hardware Tier Switch Handler
  hardwareTierSelect.addEventListener('change', async (e) => {
    const selectedTier = e.target.value;
    try {
      const res = await fetch('/api/hardware/tier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: selectedTier })
      });
      if (res.ok) {
        const data = await res.json();
        updateTutorTierDesc(data.active_model);
        hudStatusEl.textContent = `Tier 변경됨: ${selectedTier}`;
      }
    } catch (err) {
      console.error(err);
    }
  });

  // 3. Chat Message Handling
  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = chatInput.value.trim();
    if (!query) return;

    // Append User Message
    appendMessage('user', query);
    chatInput.value = '';
    sendBtn.disabled = true;
    sendBtn.textContent = '생성 및 검증 중...';
    hudStatusEl.textContent = 'Upstage Supervisor 검증 진행 중...';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query })
      });

      if (res.ok) {
        const data = await res.json();
        appendMessage('bot', data.answer, data.citations, data.supervisor_audit);
        
        // Update HUD
        const audit = data.supervisor_audit;
        hudStatusEl.textContent = `Groundedness: ${AUDIT_LABELS[audit.status]}`;
      } else {
        const error = await res.json().catch(() => ({}));
        appendMessage('bot', typeof error.detail === 'string' ? error.detail : '오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
        hudStatusEl.textContent = 'Groundedness: 답변 없음';
      }
    } catch (err) {
      appendMessage('bot', '서버와 통신할 수 없습니다.');
      hudStatusEl.textContent = 'Groundedness: 답변 없음';
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = '질문하기';
    }
  });

  function appendMessage(sender, text, citations = [], audit = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}-message`;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = sender === 'user' ? '나' : 'AI';

    const body = document.createElement('div');
    body.className = 'msg-body';
    
    const p = document.createElement('p');
    p.textContent = text;
    body.appendChild(p);

    // If Citations exist
    if (citations && citations.length > 0) {
      const citBox = document.createElement('div');
      citBox.className = 'citation-box';
      citBox.innerHTML = '<div class="citation-title">🔗 블로그 원본 출처</div>';
      citations.forEach(c => {
        const link = document.createElement('a');
        link.className = 'citation-link';
        link.href = c.url;
        link.target = '_blank';
        link.textContent = `📄 ${c.title} > ${c.heading}`;
        citBox.appendChild(link);
      });
      body.appendChild(citBox);
    }

    // If Supervisor Audit exists
    if (audit) {
      const badge = document.createElement('div');
      badge.className = `supervisor-badge-tag ${audit.status === 'APPROVED' ? '' : 'not-approved'}`;
      badge.textContent = `🛡️ Upstage Supervisor: ${AUDIT_LABELS[audit.status]}`;
      if (audit.warning) badge.title = audit.warning;
      body.appendChild(badge);
    }

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(body);
    chatHistoryEl.appendChild(msgDiv);
    chatHistoryEl.scrollTop = chatHistoryEl.scrollHeight;
  }

  // Initial Run
  loadPlatformState();
});
