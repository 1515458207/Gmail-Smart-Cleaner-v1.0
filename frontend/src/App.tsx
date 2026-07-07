import React, { useEffect, useState } from 'react';
import { 
  Mail, ShieldCheck, RefreshCw, LogIn, CheckCircle, Info, 
  Inbox, Trash2, Archive, CheckSquare, AlertTriangle, UserCheck, LogOut,
  ChevronRight, Sparkles, Filter, AlertCircle, Clock, Trash
} from 'lucide-react';

interface Email {
  id: string;
  threadId: string;
  subject: string;
  sender: string;
  date: string;
  snippet: string;
  body: string;
  category: "需处理" | "可稍后看" | "直接删";
  summary: string;
  reason: string;
}

function App() {
  const [loading, setLoading] = useState(true);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [user, setUser] = useState<{ logged_in: boolean; scopes: string[] } | null>(null);
  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<"全部" | "需处理" | "可稍后看" | "直接删">("全部");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [actioning, setActioning] = useState<string | null>(null);
  
  // 批量选择状态
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // 删除二次确认状态
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // 使用 Vite 代理，所有 /api 请求自动转发到 http://localhost:8000
  // All /api requests are proxied to the backend via Vite dev server

  useEffect(() => {
    checkUserStatus();
  }, []);

  const checkUserStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/user', {
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      });
      if (res.status === 200) {
        const data = await res.json();
        setUser(data);
        if (data.logged_in) {
          fetchEmails();
        }
      } else {
        setUser({ logged_in: false, scopes: [] });
      }
    } catch (e) {
      console.error("Failed to fetch user status", e);
      setUser({ logged_in: false, scopes: [] });
    } finally {
      setLoading(false);
    }
  };

  const fetchEmails = async () => {
    setEmailsLoading(true);
    try {
      const res = await fetch('/api/emails/list', {
        credentials: 'include'
      });
      if (res.status === 200) {
        const data = await res.json();
        setEmails(data.emails || []);
        if (data.emails && data.emails.length > 0) {
          setSelectedEmail(data.emails[0]);
        }
      }
    } catch (e) {
      console.error("Error fetching emails", e);
    } finally {
      setEmailsLoading(false);
    }
  };

  const handleLogin = () => {
    // 通过 Vite 代理导航到后端登录端点，确保 cookie 始终在同一 origin (localhost:5173) 下
    window.location.href = '/api/auth/login';
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { 
        method: 'POST',
        credentials: 'include'
      });
      setUser({ logged_in: false, scopes: [] });
      setEmails([]);
      setSelectedEmail(null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // 处理单个邮件动作
  const handleSingleAction = async (action: "mark_read" | "archive" | "delete", emailId: string) => {
    setActioning(action);
    try {
      const res = await fetch('/api/emails/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, msg_ids: [emailId] })
      });
      if (res.status === 200) {
        // 从列表移除已操作的邮件
        const updated = emails.filter(e => e.id !== emailId);
        setEmails(updated);
        setSelectedIds(selectedIds.filter(id => id !== emailId));
        if (selectedEmail?.id === emailId) {
          setSelectedEmail(updated.length > 0 ? updated[0] : null);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActioning(null);
    }
  };

  // 处理批量动作
  const handleBatchAction = async (action: "mark_read" | "archive" | "delete") => {
    if (selectedIds.length === 0) return;
    
    if (action === 'delete' && !showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }

    setActioning(action);
    try {
      const res = await fetch('/api/emails/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, msg_ids: selectedIds })
      });
      if (res.status === 200) {
        const updated = emails.filter(e => !selectedIds.includes(e.id));
        setEmails(updated);
        setSelectedIds([]);
        if (selectedEmail && selectedIds.includes(selectedEmail.id)) {
          setSelectedEmail(updated.length > 0 ? updated[0] : null);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActioning(null);
      setShowDeleteConfirm(false);
    }
  };

  const toggleSelectEmail = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAllFiltered = () => {
    const filtered = emails.filter(e => selectedCategory === '全部' || e.category === selectedCategory);
    const filteredIds = filtered.map(e => e.id);
    const allSelected = filteredIds.every(id => selectedIds.includes(id));
    
    if (allSelected) {
      setSelectedIds(selectedIds.filter(id => !filteredIds.includes(id)));
    } else {
      // 合并选择
      setSelectedIds(Array.from(new Set([...selectedIds, ...filteredIds])));
    }
  };

  // 过滤邮件列表
  const filteredEmails = emails.filter(e => {
    if (selectedCategory === "全部") return true;
    return e.category === selectedCategory;
  });

  return (
    <div className="app-container">
      {/* 玻璃拟态顶部导航栏 */}
      <header className="glass-header">
        <div className="logo-group">
          <Mail className="logo-icon animated-float" />
          <span className="logo-text">Gmail Smart Cleaner</span>
          {user?.logged_in && (
            <span className="api-badge">
              <Sparkles className="badge-spark" /> Gemini Core v2.5
            </span>
          )}
        </div>
        <div className="header-status">
          {user?.logged_in ? (
            <div className="user-profile">
              <UserCheck className="user-profile-icon" />
              <button className="btn btn-secondary btn-sm" onClick={handleLogout} disabled={loading}>
                <LogOut className="btn-icon-sm" /> 退出登录
              </button>
            </div>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={handleLogin}>
              使用 Google 账号登录
            </button>
          )}
        </div>
      </header>

      {/* 主界面内容区 */}
      <main className="main-content">
        {loading ? (
          <div className="loading-card-center">
            <RefreshCw className="spin-icon" />
            <p>正在检查账户安全状态...</p>
          </div>
        ) : !user?.logged_in ? (
          /* 未登录状态大卡片 */
          <div className="hero-section">
            <div className="glass-card login-card-view">
              <div className="badge-glow">
                <ShieldCheck className="badge-icon" />
              </div>
              <h2>连接您的 Gmail 账户</h2>
              <p className="subtitle">
                使用您的 Google 账号登录。AI 会读取并自动整理最近 7 天的未读邮件。
              </p>
              
              <div className="security-notice">
                <Info className="notice-icon" />
                <div className="notice-text">
                  <strong>安全与合规保障：</strong>
                  我们只申请读取和修改标签（例如归档/删除）权限，<span>严格禁止且不申请</span>发送邮件的权限。数据仅在您当前的临时会话中处理。
                </div>
              </div>

              <button className="btn btn-primary btn-lg" onClick={handleLogin}>
                <LogIn className="btn-icon" />
                使用 Google 账号登录
              </button>
            </div>
          </div>
        ) : (
          /* 已登录后台仪表盘工作空间 */
          <div className="dashboard-layout">
            
            {/* 左侧筛选侧边栏 */}
            <aside className="sidebar">
              <div className="sidebar-title">
                <Filter className="sidebar-title-icon" /> 智能分类检索
              </div>
              <nav className="nav-menu">
                <button 
                  className={`nav-item ${selectedCategory === '全部' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('全部')}
                >
                  <Inbox className="nav-icon" />
                  <span>全部邮件</span>
                  <span className="count-badge">{emails.length}</span>
                </button>
                <button 
                  className={`nav-item category-action ${selectedCategory === '需处理' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('需处理')}
                >
                  <AlertCircle className="nav-icon text-error" />
                  <span>需处理</span>
                  <span className="count-badge bg-error">{emails.filter(e => e.category === '需处理').length}</span>
                </button>
                <button 
                  className={`nav-item category-later ${selectedCategory === '可稍后看' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('可稍后看')}
                >
                  <Clock className="nav-icon text-warning" />
                  <span>可稍后看</span>
                  <span className="count-badge bg-warning">{emails.filter(e => e.category === '可稍后看').length}</span>
                </button>
                <button 
                  className={`nav-item category-delete ${selectedCategory === '直接删' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('直接删')}
                >
                  <Trash className="nav-icon text-success" />
                  <span>建议直接删</span>
                  <span className="count-badge bg-success">{emails.filter(e => e.category === '直接删').length}</span>
                </button>
              </nav>

              {/* 批量操作工具箱 */}
              {selectedIds.length > 0 && (
                <div className="batch-toolbox animated-fade-in">
                  <div className="toolbox-title">已选中 {selectedIds.length} 封邮件</div>
                  <div className="toolbox-buttons">
                    <button className="btn btn-secondary btn-xs" onClick={() => handleBatchAction("mark_read")} disabled={!!actioning}>
                      <CheckSquare className="btn-icon-xs" /> 已读
                    </button>
                    <button className="btn btn-secondary btn-xs" onClick={() => handleBatchAction("archive")} disabled={!!actioning}>
                      <Archive className="btn-icon-xs" /> 归档
                    </button>
                    <button className="btn btn-danger btn-xs" onClick={() => handleBatchAction("delete")} disabled={!!actioning}>
                      <Trash2 className="btn-icon-xs" /> 删除
                    </button>
                  </div>
                </div>
              )}

              {/* 删除二次确认弹窗 */}
              {showDeleteConfirm && (
                <div className="modal-overlay">
                  <div className="modal-card">
                    <AlertTriangle className="modal-warning-icon" />
                    <h3>确认批量删除？</h3>
                    <p>您将把选中的 {selectedIds.length} 封邮件移入垃圾桶，该操作需要您的二次确认。</p>
                    <div className="modal-actions">
                      <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(false)}>取消</button>
                      <button className="btn btn-danger" onClick={() => handleBatchAction("delete")}>确定删除</button>
                    </div>
                  </div>
                </div>
              )}
            </aside>

            {/* 中间邮件列表区 */}
            <section className="email-list-panel">
              <div className="panel-header">
                <div className="checkbox-select-all" onClick={handleSelectAllFiltered}>
                  <div className={`checkbox-box ${
                    emails.filter(e => selectedCategory === '全部' || e.category === selectedCategory).length > 0 &&
                    emails.filter(e => selectedCategory === '全部' || e.category === selectedCategory).every(e => selectedIds.includes(e.id))
                      ? 'checked' : ''
                  }`} />
                  <span>全选本栏</span>
                </div>
                <button className="btn btn-secondary btn-xs" onClick={fetchEmails} disabled={emailsLoading}>
                  <RefreshCw className={`btn-icon-xs ${emailsLoading ? 'spin-icon' : ''}`} /> 刷新
                </button>
              </div>

              {emailsLoading ? (
                <div className="loading-state">
                  <RefreshCw className="spin-icon" />
                  <p>Gemini 正在全速提炼并智能整理您的收件箱...</p>
                </div>
              ) : filteredEmails.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle className="empty-icon" />
                  <p>没有找到符合当前筛选的未读邮件！</p>
                </div>
              ) : (
                <div className="email-scroll-list">
                  {filteredEmails.map((email) => (
                    <div 
                      key={email.id} 
                      className={`email-item ${selectedEmail?.id === email.id ? 'selected' : ''} ${email.category}`}
                      onClick={() => setSelectedEmail(email)}
                    >
                      <div className="email-item-header">
                        <div className="checkbox-container" onClick={(e) => toggleSelectEmail(email.id, e)}>
                          <div className={`checkbox-box ${selectedIds.includes(email.id) ? 'checked' : ''}`} />
                        </div>
                        <span className="email-sender-name">{email.sender.split('<')[0].trim()}</span>
                        <span className="email-category-badge">{email.category}</span>
                      </div>
                      <div className="email-subject-line">{email.subject || '(无主题)'}</div>
                      <div className="email-snippet-line">{email.summary || email.snippet}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 右侧邮件详情与AI解读区 */}
            <section className="email-detail-panel">
              {selectedEmail ? (
                <div className="detail-container">
                  {/* AI 智能解读面板 */}
                  <div className="ai-summary-card">
                    <div className="ai-title">
                      <Sparkles className="ai-icon" /> Gemini AI 智能提炼解读
                    </div>
                    <div className="ai-summary-text">
                      <strong>AI 摘要：</strong>{selectedEmail.summary || '暂无AI摘要数据'}
                    </div>
                    <div className="ai-reason-text">
                      <strong>分类判定：</strong>邮件被智能判定为 <span>{selectedEmail.category}</span>，判定原因为「{selectedEmail.reason || '常规分类'}」。
                    </div>
                  </div>

                  <div className="detail-actions">
                    <button className="btn btn-secondary" onClick={() => handleSingleAction("mark_read", selectedEmail.id)} disabled={!!actioning}>
                      标记已读
                    </button>
                    <button className="btn btn-secondary" onClick={() => handleSingleAction("archive", selectedEmail.id)} disabled={!!actioning}>
                      一键归档
                    </button>
                    <button className="btn btn-danger" onClick={() => handleSingleAction("delete", selectedEmail.id)} disabled={!!actioning}>
                      移入垃圾桶
                    </button>
                  </div>

                  <div className="email-meta-info">
                    <h2>{selectedEmail.subject || '(无主题)'}</h2>
                    <div className="meta-row">
                      <span><strong>发件人：</strong>{selectedEmail.sender}</span>
                    </div>
                    <div className="meta-row">
                      <span><strong>接收时间：</strong>{selectedEmail.date}</span>
                    </div>
                  </div>

                  <div className="email-body-content">
                    {selectedEmail.body ? (
                      <pre>{selectedEmail.body}</pre>
                    ) : (
                      <p className="no-content-notice">（该邮件没有文本正文）</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="no-selected-state">
                  <Mail className="placeholder-icon" />
                  <p>选择一封邮件来查看其详细内容与 AI 摘要</p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="footer-info">
        <p>© 2026 Gmail Smart Cleaner. Securely powered by Google Gemini & ADK 2.0.</p>
      </footer>
    </div>
  );
}

export default App;
