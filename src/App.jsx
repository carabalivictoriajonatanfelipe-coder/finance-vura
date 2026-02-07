import logo from "./logo.png";
import { useState, useEffect, useRef } from "react";

export default function App() {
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

  const clearLastAction = () => setTimeout(() => setLastAction(null), 3000);

  const addIncome = () => {
    const concept = prompt("Concepto del ingreso:") || "Otros";
    const invoice = prompt("Factura (opcional):") || "";
    const amount = Number(prompt("Monto del ingreso:"));
    if (!amount) return;

    saveHistory();
    setTransactions([...transactions, { id: Date.now(), type: "income", amount, category: concept, invoice }]);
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

    // Selección de carpeta de ingreso
    const incomeFolders = [...new Set(transactions.filter(t => t.type === "income").map(t => t.category))];
    let selectedFolder = "Total ingresos";
    if (incomeFolders.length > 0) {
      const folderString = incomeFolders.map((f, i) => `${i + 1}. ${f}`).join("\n");
      const folderIndex = Number(prompt(`Seleccione la carpeta de ingreso para calcular porcentaje:\n${folderString}\n0 para usar total ingresos`));
      if (folderIndex > 0 && folderIndex <= incomeFolders.length) selectedFolder = incomeFolders[folderIndex - 1];
    }

    // Calcular porcentaje sobre carpeta seleccionada
    let baseTotal = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    if (selectedFolder !== "Total ingresos") {
      baseTotal = transactions.filter(t => t.type === "income" && t.category === selectedFolder).reduce((sum, t) => sum + t.amount, 0);
    }
    const percentage = baseTotal ? ((finalAmount / baseTotal) * 100).toFixed(1) : 0;

    saveHistory();
    setTransactions([...transactions, { id: Date.now(), type: "expense", amount: finalAmount, extra, percentage, category: concept, invoice, relatedFolder: selectedFolder }]);
    setLastAction(`Egreso $${finalAmount} agregado a carpeta '${selectedFolder}'`);
    clearLastAction();
  };

  const deleteTransaction = (id) => {
    const tx = transactions.find(t => t.id === id);
    saveHistory();
    setTransactions(transactions.filter(tx => tx.id !== id));
    setLastAction(`Movimiento $${tx.amount} eliminado`);
    clearLastAction();
  };

  const resetAll = () => {
    if (!confirm("¿Borrar todos los movimientos?")) return;
    saveHistory();
    setTransactions([]);
    localStorage.removeItem("transactions");
    setLastAction("Todos los movimientos fueron eliminados");
    clearLastAction();
  };

  const undo = () => {
    if (!history.length) return alert("No hay acciones para deshacer.");
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setFuture(prev => [...prev, transactions]);
    setTransactions(previous);
    setLastAction("Última acción deshecha");
    clearLastAction();
  };

  const redo = () => {
    if (!future.length) return alert("No hay acciones para rehacer.");
    const next = future[future.length - 1];
    setFuture(future.slice(0, -1));
    setHistory(prev => [...prev, transactions]);
    setTransactions(next);
    setLastAction("Acción rehecha");
    clearLastAction();
  };

  const totalIncome = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const groupByCategory = (items) => items.reduce((groups, t) => {
    if (!groups[t.category]) groups[t.category] = [];
    groups[t.category].push(t);
    return groups;
  }, {});

  const toggleFolder = (category) => {
    setFoldersOpen({ ...foldersOpen, [category]: !foldersOpen[category] });
  };

  const printReport = () => {
    if (!reportRef.current) return;
    const printContents = reportRef.current.innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  };

  return (
    <div style={{ padding: 20, maxWidth: 700, margin: "auto", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img src={logo} width="150" />
        <h1>Finanzas organizadas</h1>
      </div>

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
        <div style={{ padding: "10px 15px", background: "#4caf50", color: "white", borderRadius: 5, marginBottom: 15, textAlign: "center" }}>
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
              {Object.keys(grouped).length === 0 && <p>No hay movimientos</p>}

              {Object.entries(grouped).map(([category, items]) => {
                const categoryTotal = items.reduce((sum, t) => sum + t.amount, 0);

                return (
                  <div key={category} style={{ marginBottom: 15, border: "1px solid #ccc", borderRadius: 5, padding: 10 }}>
                    <div style={{ fontWeight: "bold", fontSize: 16 }}>
                      {category} ({items.length}) - Total: ${categoryTotal}
                    </div>

                    <ul style={{ marginLeft: 20, marginTop: 5 }}>
                      {items.map(t => (
                        <li key={t.id} style={{ marginBottom: 5 }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>
                              ${t.amount} {t.extra > 0 && `| Restado: ${t.extra}`} {type === "expense" && `| % sobre carpeta '${t.relatedFolder}': ${t.percentage}%`}
                            </span>
                            <button
                              onClick={() => { if (confirm("¿Eliminar este movimiento?")) deleteTransaction(t.id); }}
                              style={{ marginLeft: 10 }}
                            >
                              ❌
                            </button>
                          </div>
                          <div style={{ fontSize: 12, fontStyle: "italic" }}>
                            Concepto: {t.category} {t.invoice && `| Factura: ${t.invoice}`}
                          </div>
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
