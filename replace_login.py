import re
import os

filepath = os.path.join(os.path.dirname(__file__), 'src', 'components', 'LoginScreen.jsx')
with open(filepath, 'r') as f:
    code = f.read()

# Add mode state
code = re.sub(r'const \[errorMsg, setErrorMsg\] = useState\(\'\'\);', "const [errorMsg, setErrorMsg] = useState('');\n  const [mode, setMode] = useState('login');\n  const [name, setName] = useState('');", code)

# Update handleSubmit
new_submit = """
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Por favor ingresa tu correo');
      return;
    }
    if (!pin.trim()) {
      setErrorMsg('Por favor ingresa tu PIN');
      return;
    }

    setIsLoggingIn(true);
    setErrorMsg('');

    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await api.login({ email: email.trim(), pin: pin.trim() });
      } else {
        loggedUser = await api.register({ name: name.trim(), email: email.trim(), pin: pin.trim() });
      }
      onLoginSuccess(loggedUser);
    } catch (err) {
      setErrorMsg(err.message || 'Error en autenticación');
    } finally {
      setIsLoggingIn(false);
    }
  };
"""
code = re.sub(r'const handleSubmit = async \(e\) => \{[\s\S]*?\n  \};\n', new_submit, code)

tabs = """
        {/* Tabs Iniciar Sesion / Registro */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <button 
            type="button"
            style={{
              flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
              background: mode === 'login' ? 'var(--accent-emerald)' : 'rgba(255,255,255,0.05)',
              color: mode === 'login' ? 'white' : 'var(--text-secondary)',
              fontWeight: 600, cursor: 'pointer'
            }}
            onClick={() => { setMode('login'); setErrorMsg(''); }}
          >
            Iniciar Sesión
          </button>
          <button 
            type="button"
            style={{
              flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
              background: mode === 'register' ? 'var(--accent-emerald)' : 'rgba(255,255,255,0.05)',
              color: mode === 'register' ? 'white' : 'var(--text-secondary)',
              fontWeight: 600, cursor: 'pointer'
            }}
            onClick={() => { setMode('register'); setErrorMsg(''); }}
          >
            Crear Cuenta
          </button>
        </div>

        {/* Mensaje de Error */}
"""
code = re.sub(r'\{/\* Mensaje de Error \*/\}', tabs, code)

name_input = """
          {/* Nombre (solo en registro) */}
          {mode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Nombre</label>
              <input type="text" className="input-field" placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', height: '46px', paddingLeft: '14px' }} />
            </div>
          )}
"""
code = re.sub(r'\{/\* Correo \*/\}', name_input + "\n          {/* Correo */}", code)

code = re.sub(r'>\{isLoggingIn \? \'Verificando credenciales\.\.\.\' : \'Iniciar Sesión\'\}<', ">{isLoggingIn ? 'Verificando...' : (mode === 'login' ? 'Iniciar Sesión' : 'Crear mi cuenta')}<", code)

with open(filepath, 'w') as f:
    f.write(code)

print("Updated LoginScreen.jsx")
