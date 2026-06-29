import { useMemo, useRef, useState } from 'react';
import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';

const QUICK_PROMPTS = [
  'How much did I spend this month?',
  'Which category is highest?',
  'Did I exceed any budget?',
  'Lacag intee ii hartay?',
  'Category kee ugu kharash badan?',
  'Bishan meeqa ayaan bixiyay?',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Ask me about your budgets, expenses, categories, reports, or alerts. Waxaad i weydiin kartaa English ama Af-Soomaali.',
    },
  ]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const canSend = useMemo(() => draft.trim().length > 0 && !loading, [draft, loading]);

  const sendMessage = async (text = draft) => {
    const message = text.trim();
    if (!message || loading) return;

    setDraft('');
    setMessages((items) => [...items, { role: 'user', content: message }]);
    setLoading(true);

    try {
      const { data } = await api.post('/assistant/chat', { message });
      setMessages((items) => [...items, {
        role: 'assistant',
        content: data.answer,
        suggestions: data.suggestions || [],
      }]);
    } catch (err) {
      setMessages((items) => [...items, {
        role: 'assistant',
        content: err.response?.data?.error || 'I could not answer that right now. Please try again.',
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  return (
    <>
      <PageHeader
        title="Budget Assistant"
        subtitle="Ask questions about your budgeting data in English or Af-Soomaali."
      />

      <div className="assistant-shell">
        <div className="assistant-panel">
          <div className="assistant-messages">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`assistant-row ${message.role}`}>
                <div className="assistant-avatar">
                  <i className={`bi ${message.role === 'user' ? 'bi-person' : 'bi-stars'}`} />
                </div>
                <div className="assistant-bubble">
                  <div>{message.content}</div>
                  {message.suggestions?.length > 0 && (
                    <div className="assistant-suggestions">
                      {message.suggestions.slice(0, 4).map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => sendMessage(suggestion)}
                          disabled={loading}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="assistant-row assistant">
                <div className="assistant-avatar"><i className="bi bi-stars" /></div>
                <div className="assistant-bubble text-muted-2">
                  <i className="bi bi-hourglass-split me-2" />Checking your budget data...
                </div>
              </div>
            )}
          </div>

          <div className="assistant-quick">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            className="assistant-composer"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              ref={inputRef}
              className="form-control"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask: How much did I spend this month? / Lacag intee ii hartay?"
              maxLength={500}
            />
            <button type="submit" className="btn btn-primary" disabled={!canSend}>
              <i className="bi bi-send me-1" />Send
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
