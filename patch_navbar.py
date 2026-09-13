import re
import os

filepath = os.path.join(os.path.dirname(__file__), 'src', 'components', 'Navbar.jsx')
with open(filepath, 'r') as f:
    code = f.read()

# Add onOpenChangePin to props
code = re.sub(r"onOpenAddExpense,", "onOpenAddExpense,\n  onOpenChangePin,", code)

# Add Lock import if not present
if 'Lock' not in code:
    code = re.sub(r"LogOut,", "LogOut,\n  Lock,", code)

# Add the button
button_code = """
            {/* Botón Cambiar PIN */}
            <button
              className="btn btn-secondary"
              onClick={onOpenChangePin}
              title="Cambiar PIN/Contraseña"
              style={{
                color: 'var(--text-secondary)',
                padding: '8px 14px',
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Lock size={15} />
              <span>Cambiar PIN</span>
            </button>
"""
code = re.sub(r"\{/\* Botón Visible y Destacado de Cerrar Sesión \*/\}", button_code + "\n            {/* Botón Visible y Destacado de Cerrar Sesión */}", code)

with open(filepath, 'w') as f:
    f.write(code)

print("Navbar.jsx updated")
