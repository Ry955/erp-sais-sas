"use client";

import { useState, useRef, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createSaleAction, createSaleCreditAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Barcode, Trash2, Plus, Minus, User, CheckCircle, X, CreditCard } from "lucide-react";

interface Article {
  id:          string;
  code:        string;
  designation: string;
  salePrice:   number;
  taxRate:     number;
  photoUrl:    string | null;
  barcodes:    string[];
  stock:       number;
}

interface Customer {
  id:        string;
  firstName: string;
  lastName:  string;
  code:      string;
  points:    number;
}

interface CartItem {
  article:   Article;
  quantity:  number;
  unitPrice: number;
  discount:  number;
}

interface SessionInfo {
  registerName:  string;
  locationName:  string;
  openingAmount: number;
  openedAt:      string;
}

interface Props {
  sessionId:   string;
  sessionInfo: SessionInfo;
  articles:    Article[];
  customers:   Customer[];
}

const PAYMENT_METHODS = [
  { value: "CASH",     label: "Espèces" },
  { value: "CARD",     label: "Carte" },
  { value: "TRANSFER", label: "Virement" },
  { value: "CHEQUE",   label: "Chèque" },
  { value: "CREDIT",   label: "Crédit" },
];

export function PosInterface({ sessionId, sessionInfo, articles, customers }: Props) {
  const router = useRouter();
  const [cart, setCart]             = useState<CartItem[]>([]);
  const [search, setSearch]         = useState("");
  const [customerSearch, setCsearch]= useState("");
  const [selectedCustomer, setCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPayMethod]   = useState("CASH");
  const [paymentRef, setPayRef]         = useState("");
  const [amountGiven, setAmountGiven]   = useState("");
  const [installments, setInstallments] = useState(3);
  const [successRef, setSuccessRef]     = useState<string | null>(null);
  const [creditRef, setCreditRef]       = useState<string | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [isPending, startTransition]    = useTransition();
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const filteredArticles = articles.filter(
    (a) =>
      search.length >= 2 &&
      (a.designation.toLowerCase().includes(search.toLowerCase()) ||
        a.code.toLowerCase().includes(search.toLowerCase()) ||
        a.barcodes.some((b) => b.includes(search)))
  );

  const filteredCustomers = customers.filter(
    (c) =>
      customerSearch.length >= 2 &&
      (`${c.firstName} ${c.lastName}`.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.code.toLowerCase().includes(customerSearch.toLowerCase()))
  );

  function addToCart(article: Article) {
    setCart((prev) => {
      const existing = prev.find((i) => i.article.id === article.id);
      if (existing) {
        return prev.map((i) =>
          i.article.id === article.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { article, quantity: 1, unitPrice: article.salePrice, discount: 0 }];
    });
    setSearch("");
    barcodeInputRef.current?.focus();
  }

  function updateQty(idx: number, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((_, i) => i !== idx));
    } else {
      setCart((prev) => prev.map((item, i) => i === idx ? { ...item, quantity: qty } : item));
    }
  }

  function removeFromCart(idx: number) {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  }

  const total = cart.reduce((sum, l) => sum + l.quantity * (l.unitPrice - l.discount), 0);

  function handleBarcodeInput(value: string) {
    const article = articles.find((a) => a.barcodes.includes(value) || a.code === value);
    if (article) {
      addToCart(article);
      setSearch("");
    } else {
      setSearch(value);
    }
  }

  const given   = parseFloat(amountGiven) || 0;
  const change  = paymentMethod === "CASH" && given >= total ? given - total : null;
  const canSell = cart.length > 0 && !isPending
    && (paymentMethod !== "CASH"   || given >= total)
    && (paymentMethod !== "CREDIT" || !!selectedCustomer);

  function handleSell() {
    setError(null);
    const lines = cart.map((l) => ({
      articleId: l.article.id,
      quantity:  l.quantity,
      unitPrice: l.unitPrice,
      discount:  l.discount,
    }));

    startTransition(async () => {
      let res: { error?: string; success?: boolean; reference?: string; creditRef?: string };

      if (paymentMethod === "CREDIT") {
        res = await createSaleCreditAction({
          sessionId,
          customerId:   selectedCustomer!.id,
          lines,
          installments,
        });
      } else {
        res = await createSaleAction({
          sessionId,
          customerId:    selectedCustomer?.id,
          lines,
          paymentMethod,
          paymentAmount: total,
          paymentRef:    paymentRef || undefined,
        });
      }

      if (res.error) {
        setError(res.error);
      } else if (res.success) {
        setSuccessRef(res.reference ?? "OK");
        setCreditRef(res.creditRef ?? null);
        setCart([]);
        setCustomer(null);
        setPayRef("");
        setAmountGiven("");
        setInstallments(3);
      }
    });
  }

  if (successRef) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center max-w-sm">
          <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Vente enregistrée</h2>
          <p className="text-gray-500 mb-1">Référence vente :</p>
          <p className="font-mono font-bold text-blue-700 text-lg">{successRef}</p>
          {creditRef && (
            <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
              <div className="flex items-center justify-center gap-2 mb-1">
                <CreditCard size={14} className="text-orange-600" />
                <p className="text-sm font-semibold text-orange-700">Crédit créé</p>
              </div>
              <p className="font-mono text-sm font-bold text-orange-700">{creditRef}</p>
              <p className="text-xs text-orange-500 mt-1">{installments} mensualité{installments > 1 ? "s" : ""}</p>
            </div>
          )}
          {selectedCustomer && !creditRef && (
            <p className="text-sm text-green-600 mt-2">Points fidélité ajoutés ✓</p>
          )}
          <Button className="mt-6 w-full" onClick={() => { setSuccessRef(null); setCreditRef(null); router.refresh(); }}>
            Nouvelle vente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100">
      {/* Left: Article search & cart */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Session bar */}
        <div className="bg-gray-900 text-white px-4 py-2 flex items-center gap-4 text-sm">
          <span className="font-medium">{sessionInfo.registerName}</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-300">{sessionInfo.locationName}</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-300">
            Fond : {sessionInfo.openingAmount.toFixed(2)} €
          </span>
        </div>

        {/* Barcode / Search input */}
        <div className="bg-white border-b border-gray-200 p-3">
          <div className="relative">
            <Barcode size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={barcodeInputRef}
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleBarcodeInput(search);
              }}
              placeholder="Scanner un code-barres ou rechercher un article..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Article results dropdown */}
          {filteredArticles.length > 0 && (
            <div className="mt-2 border border-gray-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
              {filteredArticles.slice(0, 10).map((a) => (
                <button
                  key={a.id}
                  onClick={() => addToCart(a)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-blue-50 text-left border-b border-gray-100 last:border-0"
                >
                  {a.photoUrl ? (
                    <img src={a.photoUrl} alt="" className="w-9 h-9 rounded object-cover border border-gray-200 flex-shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded bg-gray-100 border border-gray-200 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{a.designation}</p>
                    <p className="text-xs text-gray-400">{a.code} — Stock: {a.stock}</p>
                  </div>
                  <span className="font-bold text-gray-900 flex-shrink-0">{a.salePrice.toFixed(2)} €</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cart */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 py-20 text-sm">
              Scannez ou recherchez un article pour commencer
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={item.article.id} className="bg-white rounded-lg border border-gray-200 p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{item.article.designation}</p>
                  <p className="text-xs text-gray-400">{item.article.code}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(idx, item.quantity - 1)} className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200">
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min="0.001"
                    step="1"
                    value={item.quantity}
                    onChange={(e) => updateQty(idx, parseFloat(e.target.value) || 0)}
                    className="w-16 text-center border border-gray-200 rounded px-1 py-0.5 text-sm"
                  />
                  <button onClick={() => updateQty(idx, item.quantity + 1)} className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200">
                    <Plus size={12} />
                  </button>
                </div>
                <p className="text-sm font-semibold w-20 text-right">
                  {(item.quantity * item.unitPrice).toFixed(2)} €
                </p>
                <button onClick={() => removeFromCart(idx)} className="text-red-400 hover:text-red-600">
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Payment panel */}
      <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
        {/* Customer */}
        <div className="p-4 border-b border-gray-100">
          {selectedCustomer ? (
            <div className="flex items-center justify-between bg-blue-50 rounded-lg p-2">
              <div className="flex items-center gap-2">
                <User size={16} className="text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    {selectedCustomer.firstName} {selectedCustomer.lastName}
                  </p>
                  <p className="text-xs text-blue-600">{selectedCustomer.points} points</p>
                </div>
              </div>
              <button onClick={() => setCustomer(null)} className="text-blue-400 hover:text-blue-600">
                <X size={14} />
              </button>
            </div>
          ) : (
            <div>
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={customerSearch}
                  onChange={(e) => setCsearch(e.target.value)}
                  placeholder="Associer un client..."
                  className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {filteredCustomers.length > 0 && (
                <div className="mt-1 border border-gray-200 rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                  {filteredCustomers.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setCustomer(c); setCsearch(""); }}
                      className="w-full px-3 py-2 hover:bg-gray-50 text-left text-sm border-b border-gray-100 last:border-0"
                    >
                      <p className="font-medium">{c.firstName} {c.lastName}</p>
                      <p className="text-xs text-gray-400">{c.code} — {c.points} pts</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="p-4 border-b border-gray-100 space-y-2">
          <div className="flex justify-between text-sm text-gray-500">
            <span>{cart.length} article(s)</span>
            <span>{cart.reduce((s, l) => s + l.quantity, 0)} unité(s)</span>
          </div>
          <div className="flex justify-between font-bold text-xl text-gray-900">
            <span>Total</span>
            <span>{total.toFixed(2)} €</span>
          </div>
        </div>

        {/* Payment */}
        <div className="p-4 space-y-3 flex-1">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Paiement</p>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setPayMethod(m.value)}
                  className={`py-2 rounded-lg border text-sm font-medium transition-colors ${
                    paymentMethod === m.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === "CASH" && (
            <div className="space-y-2">
              <Input
                type="number"
                step="0.01"
                min={total}
                placeholder={`Montant reçu (min ${total.toFixed(2)} €)`}
                value={amountGiven}
                onChange={(e) => setAmountGiven(e.target.value)}
              />
              {change !== null && (
                <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex justify-between items-center">
                  <span className="text-sm text-green-700 font-medium">Monnaie à rendre</span>
                  <span className="text-lg font-bold text-green-700">{change.toFixed(2)} €</span>
                </div>
              )}
              {amountGiven && given < total && (
                <p className="text-xs text-red-500">Montant insuffisant ({(total - given).toFixed(2)} € manquant)</p>
              )}
            </div>
          )}
          {(paymentMethod === "CARD" || paymentMethod === "CHEQUE" || paymentMethod === "TRANSFER") && (
            <Input
              placeholder="Référence (optionnel)"
              value={paymentRef}
              onChange={(e) => setPayRef(e.target.value)}
            />
          )}
          {paymentMethod === "CREDIT" && (
            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-500 mb-1">Nombre de mensualités</p>
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 6, 9, 12].map((n) => (
                    <button
                      key={n}
                      onClick={() => setInstallments(n)}
                      className={`py-1.5 rounded border text-sm font-medium transition-colors ${
                        installments === n
                          ? "bg-orange-500 text-white border-orange-500"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {n}x
                    </button>
                  ))}
                </div>
              </div>
              {total > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-orange-600 font-medium">
                    {installments}x {(total / installments).toFixed(2)} €/mois
                  </p>
                </div>
              )}
              {!selectedCustomer && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <User size={11} /> Client requis pour un crédit
                </p>
              )}
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 mb-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Sell button */}
        <div className="p-4">
          <Button
            className={`w-full h-12 text-base ${paymentMethod === "CREDIT" ? "bg-orange-500 hover:bg-orange-600" : ""}`}
            disabled={!canSell}
            onClick={handleSell}
          >
            {isPending
              ? "Traitement..."
              : paymentMethod === "CREDIT"
                ? `Crédit ${installments}x — ${(total / installments).toFixed(2)} €/mois`
                : `Encaisser ${total.toFixed(2)} €`}
          </Button>
        </div>
      </div>
    </div>
  );
}
