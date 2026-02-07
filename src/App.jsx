import logo from "./logo.png";
import { useState, useEffect, useRef } from "react";

// 🔒 CAMBIA TU CONTRASEÑA AQUÍ
const PASSWORD = "contraseña";

export default function App() {

  // ===== LOGIN =====
  const [authorized, setAuthorized] = useState(
    localStorage.getItem("auth") === "ok"
  );
  const [passwordInput, setPasswordInput] = useState("");

  const login = () => {
    if (passwordInput === PASSWORD) {
      setAuthorized(true);
      localStorage.setItem("auth", "ok");
    } else alert("Contraseña incorrecta");
  };

  const logout = () => {
    setAuthorized(false);
    localStorage.removeItem("auth");
  };

  // ===== TU SISTEMA ORIGINAL =====

  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem("transactions");
    return saved ? JSON.parse(saved) : [];
  });

  const [foldersOpen, setFoldersOpen] = useState({});
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [lastAction, setLastAction] = useState(null);
  const reportRef = useRef();

  useEffect(() => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
  }, [transactions]);

  const saveHistory = () => {
    setHistory(prev => [...prev, transactions]);
    setFuture([]);
  };

  const clearLastAction = () =>
    setTimeout(() => setLastAction(null), 3000);

  const addIncome = () => {
    const concept = prompt("Concepto del ingreso:") || "Otros";
    const invoice = prompt("Factura (opcional):") || "";
    const amount = Number(prompt("Monto del ingreso:"));
    if (!amount) return;

    saveHistory();

    setTransactions([
      ...transactions,
      { id: Date.now(), type: "income", amount, category: concept, invoice }
    ]);

    setLastAction(`Ingreso $${amount} agregado`);
    clearLastAction();
  };

  const addExpense = () => {
    const concept = prompt("Concepto del egreso:") || "Otros";
    const invoice = prompt("Factura (opcional):") || "";
    const amount = Number(prompt("Monto del egreso:"));
    if (!amount) return;

    const extra = Number(prompt("Valor extra a restar (0 si no aplica):")) || 0;
    const finalAmount = amount - extra;

    const incomeFolders = [
      ...new Set(
        transactions
          .filter(t => t.type === "income")
          .map(t => t.category)
      )
    ];

    let selectedFolder = "Total ingresos";

    if (incomeFolders.length > 0) {
      const folderString = incomeFolders
        .map((f, i) => `${i + 1}. ${f}`)
        .join("\n");

      const folderIndex = Number(
        prompt(
          `Seleccione carpeta para calcular porcentaje:\n${folderString}\n0 = total`
        )
      );

      if (folderIndex > 0 && folderIndex <= incomeFolders.length) {
        selectedFolder = incomeFolders[folderIndex - 1];
      }
    }

    let baseTotal = transactions
      .filter(t => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);

    if (selectedFolder !== "Total ingresos") {
      baseTotal = transactions
        .filter(
          t => t.type === "income" && t.category === selectedFolder
        )
        .reduce((s, t) => s + t.amount, 0);
    }

    const percentage = baseTotal
      ? ((finalAmount / baseTotal) * 100).toFixed(1)
      : 0;

    saveHistory();

    setTransactions([
      ...transactions,
      {
        id: Date.now(),
        type: "expense",
        amount: finalAmount,
        extra,
        percentage,
        category: concept,
        invoice,
        relatedFolder: selectedFolder
      }
    ]);

    setLastAction(
      `Egreso $${finalAmount} agregado a '${selectedFolder}'`
    );

    clearLastAction();
  };

  const deleteTransaction = id => {
    const tx = transactions.find(t => t.id === id);

    saveHistory();
    setTransactions(transactions.filter(t => t.id !== id));

    setLastAction(`Movimiento $${tx.amount} eliminado`);
    clearLastAction();
  };

  const resetAll = () => {
    if (!confirm("¿Borrar todos los movimientos?")) return;

    saveHistory();
    setTransactions([]);
    localStorage.removeItem("transactions");

    setLastAction("Todos los movimientos eliminados");
    clearLastAction();
  };

  const undo = () => {
    if (!history.length) return alert("Nada para deshacer");

    const previous = history.at(-1);

    setHistory(history.slice(0, -1));
    setFuture(prev => [...prev, transactions]);
    setTransactions(previous);

    setLastAction("Acción deshecha");
    clearLastAction();
  };

  const redo = () => {
    if (!future.length) return alert("Nada para rehacer");

    const next = future.at(-1);

    setFuture(future.slice(0, -1));
    setHistory(prev => [...prev, transactions]);
    setTransactions(next);

    setLastAction("Acción rehecha");
    clearLastAction();
  };

  const printReport = () => {
    if (!reportRef.current) return;

    const content = reportRef.current.innerHTML;
    const original = document.body.innerHTML;

    document.body.innerHTML = content;
    window.print();
    document.body.innerHTML = original;
    window.location.reload();
  };

  const totalIncome = transactions
    .filter(t => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const groupByCategory = items =>
    items.reduce((g, t) => {
      if (!g[t.category]) g[t.category] = [];
      g[t.category].push(t);
      return g;
    }, {});

  // ===== LOGIN SCREEN =====

  if (!authorized) {
    return (
      <div style={{ padding: 40, textAlign: "center" }}>
        <h2>🔒 Acceso protegido</h2>

        <input
          type="password"
          placeholder="Contraseña"
          value={passwordInput}
          onChange={e => setPasswordInput(e.target.value)}
        />

        <br /><br />

        <button onClick={login}>Entrar</button>
      </div>
    );
  }

  // ===== UI ORIGINAL =====

  return (
    <div style={{ padding: 20, maxWidth: 700, margin: "auto", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img src={logo} width="150" />
        <h1>Finanzas organizadas</h1>
      </div>

      <button onClick={logout}>🔒 Cerrar sesión</button>

      <h2>Balance: ${balance}</h2>
      <p>Entradas: ${totalIncome}</p>
      <p>Egresos: ${totalExpense}</p>

      <div style={{ marginBottom: 20, display: "flex", gap: 15, flexWrap: "wrap" }}>
        <button onClick={addIncome}>Añadir entrada</button>
        <button onClick={addExpense}>Añadir egreso</button>
        <button onClick={undo}>⬅ Deshacer</button>
        <button onClick={redo}>➡ Rehacer</button>
        <button onClick={resetAll}>Reiniciar</button>
        <button onClick={printReport}>🖨 Imprimir libro contable</button>
      </div>

      {lastAction && (
        <div style={{
          padding: "10px 15px",
          background: "#4caf50",
          color: "white",
          borderRadius: 5,
          marginBottom: 15,
          textAlign: "center"
        }}>
          {lastAction}
        </div>
      )}

      <div ref={reportRef}>
        <h3>Movimientos:</h3>

        {["income", "expense"].map(type => {
          const filtered = transactions.filter(t => t.type === type);
          const grouped = groupByCategory(filtered);
          const label = type === "income" ? "Entradas" : "Egresos";

          return (
            <div key={type} style={{ marginBottom: 30 }}>
              <h4>{label}</h4>

              {Object.entries(grouped).map(([category, items]) => {
                const total = items.reduce((s, t) => s + t.amount, 0);

                return (
                  <div key={category}
                       style={{ border: "1px solid #ccc", padding: 10, marginBottom: 10 }}>
                    <b>{category} — ${total}</b>

                    <ul>
                      {items.map(t => (
                        <li key={t.id}>
                          ${t.amount}
                          {t.extra > 0 && ` | Restado: ${t.extra}`}
                          {type === "expense" &&
                            ` | % ${t.relatedFolder}: ${t.percentage}%`}
                          <button onClick={() => deleteTransaction(t.id)}>
                            ❌
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
