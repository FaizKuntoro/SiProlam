import { useEffect, useMemo, useState } from 'react';
import { createTodo, deleteTodo, fetchTodos, updateTodo } from '../utils/api';
import './Todos.css';

export default function Todos(){
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [pendingId, setPendingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchTodos()
      .then(setTodos)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const totals = useMemo(() => {
    const completed = todos.filter((t) => t.completed).length;
    return {
      completed,
      total: todos.length,
      progress: todos.length ? Math.round((completed / todos.length) * 100) : 0,
    };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    return [...todos].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [todos]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    setSaving(true);
    try {
      const created = await createTodo({ title });
      setTodos((prev) => [...prev, created]);
      setNewTitle('');
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (todo) => {
    setPendingId(todo.id);
    try {
      const updated = await updateTodo(todo.id, { completed: !todo.completed });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setPendingId(null);
    }
  };

  const startEdit = (todo) => {
    setEditingId(todo.id);
    setEditValue(todo.title);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleEditSubmit = async (e, todo) => {
    e.preventDefault();
    const title = editValue.trim();
    if (!title) return;
    setPendingId(todo.id);
    try {
      const updated = await updateTodo(todo.id, { title });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
      cancelEdit();
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (todo) => {
    const confirmDelete = window.confirm('Remove this task?');
    if (!confirmDelete) return;
    setDeletingId(todo.id);
    try {
      await deleteTodo(todo.id);
      setTodos((prev) => prev.filter((t) => t.id !== todo.id));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="todos-page">
      <header className="todos-hero">
        <div className="todos-hero__eyebrow">Focus Board</div>
        <h1>Quiet Luxury To-Do</h1>
        <p>Capture, refine, and complete tasks in a serene workspace.</p>
        <div className="todos-hero__stats">
          <div>
            <span className="stat-label">Completed</span>
            <strong>{totals.completed}</strong>
          </div>
          <div>
            <span className="stat-label">Active</span>
            <strong>{totals.total - totals.completed}</strong>
          </div>
          <div>
            <span className="stat-label">Progress</span>
            <strong>{totals.progress}%</strong>
          </div>
        </div>
      </header>

      <section className="todos-card">
        <form className="todo-form" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="new-todo">Add a todo</label>
          <input
            id="new-todo"
            className="lux-input"
            placeholder="Capture a new priority"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={saving}
          />
          <button className="lux-button" type="submit" disabled={saving || !newTitle.trim()}>
            {saving ? 'Saving…' : 'Add Task'}
          </button>
        </form>
        <p className="todo-form__hint">Tip: Short, outcome-based tasks keep momentum high.</p>
      </section>

      {error && <div className="todos-alert" role="alert">{error}</div>}

      <section className="todos-list" aria-live="polite">
        {loading ? (
          <div className="todos-empty">Fetching your tasks…</div>
        ) : visibleTodos.length === 0 ? (
          <div className="todos-empty">
            <h2>Nothing on deck</h2>
            <p>Add a task to start curating your plan.</p>
          </div>
        ) : (
          visibleTodos.map((todo) => {
            const isEditing = editingId === todo.id;
            const isWorking = pendingId === todo.id;
            const isDeleting = deletingId === todo.id;
            return (
              <article
                key={todo.id}
                className={`todo-item${todo.completed ? ' is-complete' : ''}`}
              >
                <div className="todo-item__main">
                  <button
                    type="button"
                    className={`todo-toggle${todo.completed ? ' is-active' : ''}`}
                    onClick={() => handleToggle(todo)}
                    disabled={isWorking || isEditing}
                    aria-pressed={todo.completed}
                    aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    <span />
                  </button>
                  <div>
                    <p className="todo-title">{todo.title}</p>
                    <p className="todo-meta">#{todo.id}</p>
                  </div>
                </div>

                <div className="todo-item__actions">
                  {isEditing ? (
                    <form className="todo-edit" onSubmit={(e) => handleEditSubmit(e, todo)}>
                      <input
                        className="lux-input"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        autoFocus
                      />
                      <div className="todo-edit__buttons">
                        <button className="lux-button" type="submit" disabled={isWorking}>
                          Save
                        </button>
                        <button className="lux-button lux-button--ghost" type="button" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <button
                        className="lux-button lux-button--ghost"
                        type="button"
                        onClick={() => startEdit(todo)}
                      >
                        Edit
                      </button>
                      <button
                        className="lux-button lux-button--ghost danger"
                        type="button"
                        onClick={() => handleDelete(todo)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? 'Removing…' : 'Delete'}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
