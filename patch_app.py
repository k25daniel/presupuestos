import re
import os

filepath = os.path.join(os.path.dirname(__file__), 'src', 'App.jsx')
with open(filepath, 'r') as f:
    code = f.read()

# Import ChangePinModal
if 'ChangePinModal' not in code:
    code = re.sub(r"import \{ LoginScreen \} from '\./components/LoginScreen';", "import { LoginScreen } from './components/LoginScreen';\nimport { ChangePinModal } from './components/ChangePinModal';", code)

# Add state
if 'showChangePinModal' not in code:
    code = re.sub(r"const \[showAddExpenseModal, setShowAddExpenseModal\] = useState\(false\);", "const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);\n  const [showChangePinModal, setShowChangePinModal] = useState(false);", code)

# Pass to Navbar
code = re.sub(r"onLogout=\{handleLogout\}", "onOpenChangePin={() => setShowChangePinModal(true)}\n        onLogout={handleLogout}", code)

# Render Modal
modal_code = """
      {/* MODAL CAMBIAR PIN */}
      {showChangePinModal && (
        <ChangePinModal onClose={() => setShowChangePinModal(false)} />
      )}
    </div>
  );
"""
code = re.sub(r"    </div>\n  \);\n\}", modal_code + "}", code)

with open(filepath, 'w') as f:
    f.write(code)

print("App.jsx updated")
