"use client";

import { useState } from "react";
import { format } from "date-fns";
import {
  Trash2,
  Plus,
  PiggyBank,
  Target,
  Landmark,
  Receipt,
} from "lucide-react";
import {
  useTripStore,
  type Expense,
  type Saving,
  type BudgetEstimate,
} from "@/lib/store";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BudgetChart } from "@/components/BudgetChart";
import { toast } from "sonner";

const DEFAULT_CATEGORIES = [
  "Transportasi",
  "Hotel",
  "Makanan",
  "Wisata",
  "Belanja",
  "Lainnya",
];

export default function BudgetPage() {
  const { trips, activeTripId, profile, addExpense, deleteExpense, updateTrip } =
    useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);

  const [contributor, setContributor] = useState("");
  const [saveAmount, setSaveAmount] = useState("");

  const [estCategory, setEstCategory] = useState("");
  const [estAmount, setEstAmount] = useState("");
  const [estLink, setEstLink] = useState("");

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Keuangan Berdua" />;
  }

  const categories = activeTrip.customCategories?.length
    ? activeTrip.customCategories
    : DEFAULT_CATEGORIES;
  const savings = activeTrip.savings || [];
  const estimates = activeTrip.budgetEstimates || [];

  const totalExpenses = activeTrip.expenses.reduce(
    (acc, curr) => acc + curr.amount,
    0
  );
  const totalSavings = savings.reduce((acc, curr) => acc + curr.amount, 0);
  const totalEstimates = estimates.reduce((acc, curr) => acc + curr.amount, 0);

  const remainingBudget = activeTrip.totalBudget - totalExpenses;
  const remainingSavingsTarget = activeTrip.totalBudget - totalSavings;
  const savingPercent =
    activeTrip.totalBudget > 0
      ? Math.min(100, (totalSavings / activeTrip.totalBudget) * 100)
      : 0;

  const expensesByCategory = categories
    .map((cat) => ({
      name: cat,
      value: activeTrip.expenses
        .filter((e) => e.category === cat)
        .reduce((acc, curr) => acc + curr.amount, 0),
    }))
    .filter((cat) => cat.value > 0);

  function handleAddExpense() {
    if (!activeTrip) return;
    const numeric = parseFloat(amount);
    if (!desc.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      toast.error("Isi deskripsi dan nominal pengeluaran lebih dari 0.");
      return;
    }
    const newExpense: Expense = {
      id: crypto.randomUUID(),
      description: desc.trim(),
      amount: numeric,
      category: category || categories[0],
      date: new Date().toISOString(),
    };
    addExpense(activeTrip.id, newExpense);
    toast.success("Pengeluaran berhasil dicatat.");
    setDesc("");
    setAmount("");
  }

  function handleAddSaving() {
    if (!activeTrip) return;
    const numeric = parseFloat(saveAmount);
    if (!contributor.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      toast.error("Isi nama penyetor dan nominal tabungan lebih dari 0.");
      return;
    }
    const newSaving: Saving = {
      id: crypto.randomUUID(),
      contributor: contributor.trim(),
      amount: numeric,
      date: new Date().toISOString(),
    };
    updateTrip(activeTrip.id, { savings: [...savings, newSaving] });
    toast.success("Tabungan berdua dicatat.");
    setSaveAmount("");
  }

  function handleDeleteSaving(id: string) {
    if (!activeTrip) return;
    updateTrip(activeTrip.id, {
      savings: savings.filter((s) => s.id !== id),
    });
  }

  function handleAddEstimate() {
    if (!activeTrip) return;
    const numeric = parseFloat(estAmount);
    if (!estCategory.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      toast.error("Isi kategori dan estimasi biaya lebih dari 0.");
      return;
    }

    const cleanCategory = estCategory.trim();
    const updatedCategories = categories.includes(cleanCategory)
      ? categories
      : [...categories, cleanCategory];

    const newEstimate: BudgetEstimate = {
      id: crypto.randomUUID(),
      category: cleanCategory,
      amount: numeric,
      linkOrLocation: estLink.trim() || undefined,
    };

    updateTrip(activeTrip.id, {
      budgetEstimates: [...estimates, newEstimate],
      customCategories: updatedCategories,
    });
    toast.success("Estimasi anggaran ditambahkan.");
    setEstCategory("");
    setEstAmount("");
    setEstLink("");
  }

  function handleDeleteEstimate(id: string) {
    if (!activeTrip) return;
    updateTrip(activeTrip.id, {
      budgetEstimates: estimates.filter((e) => e.id !== id),
    });
  }

  return (
    <div className="p-5 md:p-8 max-w-6xl mx-auto space-y-6">
      <header>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Keuangan Liburan Berdua
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Pantau tabungan kalian, rencana alokasi biaya, dan pengeluaran aktual di{" "}
          <strong className="text-foreground">{activeTrip.destination}</strong>.
        </p>
      </header>

      <Tabs defaultValue="savings" className="w-full">
        <TabsList className="grid w-full max-w-[540px] grid-cols-3 h-11 p-1 rounded-xl bg-surface-panel border border-border">
          <TabsTrigger
            value="savings"
            className="rounded-lg px-2 text-xs sm:text-sm data-active:bg-primary data-active:text-primary-foreground"
          >
            <PiggyBank className="w-4 h-4 mr-1 sm:mr-1.5 shrink-0" aria-hidden="true" />
            Tabungan
          </TabsTrigger>
          <TabsTrigger
            value="planner"
            className="rounded-lg px-2 text-xs sm:text-sm data-active:bg-primary data-active:text-primary-foreground"
          >
            <Target className="w-4 h-4 mr-1 sm:mr-1.5 shrink-0" aria-hidden="true" />
            Rencana
          </TabsTrigger>
          <TabsTrigger
            value="tracker"
            className="rounded-lg px-2 text-xs sm:text-sm data-active:bg-primary data-active:text-primary-foreground"
          >
            <Receipt className="w-4 h-4 mr-1 sm:mr-1.5 shrink-0" aria-hidden="true" />
            Pengeluaran
          </TabsTrigger>
        </TabsList>

        {/* 1. TABUNGAN BERDUA */}
        <TabsContent value="savings" className="mt-6 space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <Card className="md:col-span-1 border-primary/30 bg-primary-soft rounded-2xl">
              <CardHeader>
                <CardTitle className="font-heading text-primary-ink flex items-center gap-2 text-base">
                  <Landmark className="w-5 h-5" aria-hidden="true" />
                  Target Tabungan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 tabular-nums">
                <div>
                  <p className="text-xs text-muted-foreground">Target Anggaran</p>
                  <p className="font-heading text-2xl font-bold text-foreground">
                    Rp {activeTrip.totalBudget.toLocaleString("id-ID")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Terkumpul Berdua</p>
                  <p className="font-heading text-2xl font-bold text-primary-ink">
                    Rp {totalSavings.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="pt-3 border-t border-primary/20">
                  <p className="text-xs text-muted-foreground">Kekurangan Target</p>
                  <p className="font-heading text-lg font-bold text-couple-pink-ink">
                    Rp {Math.max(0, remainingSavingsTarget).toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="w-full bg-card h-2.5 rounded-full overflow-hidden border border-border">
                  <div
                    className="h-full rounded-full bg-couple-pink"
                    style={{ width: `${savingPercent}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 rounded-2xl border-border">
              <CardHeader>
                <CardTitle className="font-heading text-base">
                  Catat Setoran Tabungan
                </CardTitle>
                <CardDescription>
                  Catat setiap dana yang kalian kumpulkan berdua sebelum berangkat.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {[profile.partnerOne, profile.partnerTwo].map((name) => (
                    <Button
                      key={name}
                      type="button"
                      size="sm"
                      variant={contributor === name ? "default" : "outline"}
                      className="min-h-9 rounded-lg text-xs"
                      onClick={() => setContributor(name)}
                    >
                      Pilih: {name}
                    </Button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="saving-contributor">Penyetor</Label>
                    <Input
                      id="saving-contributor"
                      placeholder={`Contoh: ${profile.partnerOne}`}
                      value={contributor}
                      onChange={(e) => setContributor(e.target.value)}
                      className="h-10 border-input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="saving-amount">Jumlah (IDR)</Label>
                    <Input
                      id="saving-amount"
                      type="number"
                      min="1"
                      placeholder="Contoh: 500000"
                      value={saveAmount}
                      onChange={(e) => setSaveAmount(e.target.value)}
                      className="h-10 border-input"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  type="button"
                  onClick={handleAddSaving}
                  className="min-h-11 px-5 rounded-xl"
                >
                  <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                  Simpan Setoran
                </Button>
              </CardFooter>
            </Card>
          </div>

          <Card className="rounded-2xl border-border">
            <CardHeader>
              <CardTitle className="font-heading text-base">
                Riwayat Tabungan Berdua
              </CardTitle>
            </CardHeader>
            <CardContent>
              {savings.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-6">
                  Belum ada setoran tabungan tercatat.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savings
                    .slice()
                    .reverse()
                    .map((s) => (
                      <div
                        key={s.id}
                        className="flex justify-between items-center p-3.5 border border-border rounded-xl bg-surface-panel"
                      >
                        <div>
                          <p className="font-semibold text-sm text-foreground">
                            {s.contributor}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {format(new Date(s.date), "dd MMM yyyy")}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="font-bold text-sm text-primary-ink">
                            + Rp {s.amount.toLocaleString("id-ID")}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Hapus setoran ${s.contributor}`}
                            className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                            onClick={() => handleDeleteSaving(s.id)}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. RENCANA ALOKASI */}
        <TabsContent value="planner" className="mt-6 space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <Card className="md:col-span-1 rounded-2xl border-border">
              <CardHeader>
                <CardTitle className="font-heading text-base">
                  Ringkasan Alokasi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 tabular-nums">
                <div>
                  <p className="text-xs text-muted-foreground">Target Anggaran</p>
                  <p className="font-heading text-xl font-bold text-foreground">
                    Rp {activeTrip.totalBudget.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground">Total Direncanakan</p>
                  <p className="font-heading text-xl font-bold text-foreground">
                    Rp {totalEstimates.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground">Sisa Belum Dialokasikan</p>
                  <p
                    className={`font-heading text-xl font-bold ${
                      activeTrip.totalBudget - totalEstimates < 0
                        ? "text-couple-pink-ink"
                        : "text-primary-ink"
                    }`}
                  >
                    Rp {(activeTrip.totalBudget - totalEstimates).toLocaleString("id-ID")}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 rounded-2xl border-border">
              <CardHeader>
                <CardTitle className="font-heading text-base">
                  Tambah Pos Anggaran
                </CardTitle>
                <CardDescription>
                  Rencanakan kebutuhan utama seperti penginapan, makan, dan tiket masuk.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="est-cat">Kategori</Label>
                  <Input
                    id="est-cat"
                    placeholder="Contoh: Oleh-oleh"
                    value={estCategory}
                    onChange={(e) => setEstCategory(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="est-amount">Estimasi (IDR)</Label>
                  <Input
                    id="est-amount"
                    type="number"
                    min="1"
                    placeholder="Contoh: 1000000"
                    value={estAmount}
                    onChange={(e) => setEstAmount(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="est-link">Catatan / Tautan (opsional)</Label>
                  <Input
                    id="est-link"
                    placeholder="https://... atau nama tempat"
                    value={estLink}
                    onChange={(e) => setEstLink(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  type="button"
                  onClick={handleAddEstimate}
                  className="min-h-11 px-5 rounded-xl"
                >
                  <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                  Tambah Estimasi
                </Button>
              </CardFooter>
            </Card>
          </div>

          <Card className="rounded-2xl border-border">
            <CardHeader>
              <CardTitle className="font-heading text-base">
                Daftar Alokasi Rencana
              </CardTitle>
            </CardHeader>
            <CardContent>
              {estimates.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-6">
                  Belum ada pos estimasi yang ditambahkan.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {estimates.map((e) => (
                    <div
                      key={e.id}
                      className="flex justify-between items-center p-3.5 border border-border rounded-xl bg-surface-panel gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground">
                          {e.category}
                        </p>
                        {e.linkOrLocation && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-xs">
                            {e.linkOrLocation.startsWith("http") ? (
                              <a
                                href={e.linkOrLocation}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary-ink hover:underline"
                              >
                                {e.linkOrLocation}
                              </a>
                            ) : (
                              e.linkOrLocation
                            )}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="font-bold text-sm text-foreground">
                          Rp {e.amount.toLocaleString("id-ID")}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus estimasi ${e.category}`}
                          className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                          onClick={() => handleDeleteEstimate(e.id)}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. PENGELUARAN AKTUAL */}
        <TabsContent value="tracker" className="mt-6 space-y-6">
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2 rounded-2xl border-border">
              <CardHeader>
                <CardTitle className="font-heading text-base">
                  Ke mana pengeluaran terbesar mengalir?
                </CardTitle>
                <CardDescription>
                  Proporsi pengeluaran aktual per kategori selama liburan
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-1/2">
                  <BudgetChart data={expensesByCategory} />
                </div>
                <div className="w-full md:w-1/2 space-y-3 tabular-nums">
                  <div className="p-3.5 bg-surface-panel rounded-xl border border-border">
                    <p className="text-xs text-muted-foreground">Target Anggaran</p>
                    <p className="font-heading text-xl font-bold text-foreground">
                      Rp {activeTrip.totalBudget.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="p-3.5 bg-couple-pink-soft rounded-xl border border-couple-pink/30">
                    <p className="text-xs text-couple-pink-ink font-medium">
                      Aktual Terpakai
                    </p>
                    <p className="font-heading text-xl font-bold text-couple-pink-ink">
                      Rp {totalExpenses.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="p-3.5 bg-primary-soft rounded-xl border border-primary/30">
                    <p className="text-xs text-primary-ink font-medium">
                      Sisa Anggaran
                    </p>
                    <p className="font-heading text-xl font-bold text-primary-ink">
                      Rp {remainingBudget.toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-border">
              <CardHeader>
                <CardTitle className="font-heading text-base flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
                  Catat Pengeluaran
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-desc">Deskripsi</Label>
                  <Input
                    id="exp-desc"
                    placeholder="Contoh: Makan malam Jimbaran"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="exp-amount">Jumlah (IDR)</Label>
                  <Input
                    id="exp-amount"
                    type="number"
                    min="1"
                    placeholder="Contoh: 150000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="exp-category">Kategori</Label>
                  <Select
                    value={category || categories[0]}
                    onValueChange={(val) => val && setCategory(val)}
                  >
                    <SelectTrigger id="exp-category" className="h-10 border-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  className="w-full min-h-11 rounded-xl"
                  onClick={handleAddExpense}
                >
                  Simpan Pengeluaran
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-2xl border-border">
            <CardHeader>
              <CardTitle className="font-heading text-base">
                Pengeluaran Terbaru
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeTrip.expenses.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  Belum ada pengeluaran tercatat.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeTrip.expenses
                    .slice()
                    .reverse()
                    .map((expense) => (
                      <div
                        key={expense.id}
                        className="flex items-center justify-between p-3.5 border border-border rounded-xl bg-surface-panel gap-3"
                      >
                        <div className="min-w-0">
                          <span className="block font-semibold text-sm text-foreground truncate">
                            {expense.description}
                          </span>
                          <span className="text-xs text-muted-foreground flex flex-wrap gap-2 mt-1 items-center tabular-nums">
                            <span className="bg-primary-soft text-primary-ink px-2 py-0.5 rounded-md text-[11px] font-semibold">
                              {expense.category}
                            </span>
                            {format(new Date(expense.date), "dd MMM, HH:mm")}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 tabular-nums">
                          <span className="font-bold text-sm text-couple-pink-ink">
                            - Rp {expense.amount.toLocaleString("id-ID")}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Hapus pengeluaran ${expense.description}`}
                            className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                            onClick={() => deleteExpense(activeTrip.id, expense.id)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
