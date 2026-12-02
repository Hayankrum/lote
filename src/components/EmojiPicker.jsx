const EMOJIS = [
  '📄', '📝', '📚', '📖', '🗒️', '📋', '📁', '📌',
  '✅', '☑️', '🎯', '🚀', '💡', '🌟', '⭐', '🔥',
  '🧠', '🗺️', '📅', '⏰', '💰', '📈', '🛠️', '⚙️',
  '🏠', '🌱', '🎨', '🎵', '🎮', '⚽', '☕', '🍕',
  '❤️', '👍', '🙏', '😀', '😎', '🤔', '🐛', '🧪',
  '🔬', '📦', '🧭', '🏆', '🌍', '📷', '🧩', '🔑',
]

export default function EmojiPicker({ comRemover = false, onEscolher }) {
  return (
    <div className="emoji-picker" role="listbox" aria-label="Escolher ícone" onMouseDown={(e) => e.preventDefault()}>
      {comRemover && (
        <button type="button" className="emoji-remover" onClick={() => onEscolher('')}>
          Remover ícone
        </button>
      )}
      <div className="emoji-grid">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="emoji-item"
            role="option"
            aria-label={`Ícone ${emoji}`}
            onClick={() => onEscolher(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  )
}
