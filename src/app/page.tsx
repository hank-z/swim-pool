"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Student } from "@/lib/types";
import Link from "next/link";

function getDevice() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) {
    const match = ua.match(/Android.*;\s*(.*?)\s*Build/);
    return match ? match[1] : "Android";
  }
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "未知设备";
}

export default function Home() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batchMode, setBatchMode] = useState<"deduct" | "add" | "delete" | "addStudent" | null>(null);
  const [batchAmount, setBatchAmount] = useState(1);
  const [batchNote, setBatchNote] = useState("");
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [bulkNames, setBulkNames] = useState("");
  const [bulkPhone, setBulkPhone] = useState("");
  const [bulkClasses, setBulkClasses] = useState(12);

  useEffect(() => { fetchStudents(); }, []);

  async function fetchStudents() {
    setLoading(true);
    const { data } = await supabase.from("students").select("*").order("created_at", { ascending: false });
    setStudents(data || []);
    setLoading(false);
  }

  const filtered = students.filter(
    (s) => s.name.includes(search) || (s.phone && s.phone.includes(search))
  );

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((s) => s.id)));
  }

  async function handleBatchAddStudents() {
    const names = bulkNames.split(/[\n,，、]+/).map((n) => n.trim()).filter((n) => n);
    if (names.length === 0) return;
    setBatchProcessing(true);
    const device = getDevice();
    for (const name of names) {
      const { data } = await supabase
        .from("students")
        .insert({ name, phone: bulkPhone.trim(), remaining_classes: bulkClasses })
        .select().single();
      if (data && bulkClasses > 0) {
        await supabase.from("class_logs").insert({
          student_id: data.id, type: "add", amount: bulkClasses, note: "\u521d\u59cb\u8bfe\u7a0b", device,
        });
      }
    }
    setBatchMode(null);
    setBulkNames("");
    setBulkPhone("");
    setBulkClasses(12);
    await fetchStudents();
    setBatchProcessing(false);
  }

  async function handleBatch() {
    if (selected.size === 0) return;
    const device = getDevice();
    if (batchMode === "delete") {
      if (!confirm("\u786e\u5b9a\u5220\u9664\u9009\u4e2d\u7684 " + selected.size + " \u4e2a\u5b66\u5458\u5417\uff1f")) return;
      setBatchProcessing(true);
      for (const id of Array.from(selected)) {
        await supabase.from("students").delete().eq("id", id);
      }
    } else {
      if (batchAmount <= 0) return;
      if (batchMode === "deduct") {
        const targets = students.filter((s) => selected.has(s.id));
        const insufficient = targets.filter((s) => s.remaining_classes < batchAmount);
        if (insufficient.length > 0) {
          alert("\u4ee5\u4e0b\u5b66\u5458\u5269\u4f59\u8bfe\u7a0b\u4e0d\u8db3\uff1a" + insufficient.map((s) => s.name).join(", "));
          return;
        }
      }
      setBatchProcessing(true);
      for (const id of Array.from(selected)) {
        const s = students.find((st) => st.id === id);
        if (!s) continue;
        const newRemaining = batchMode === "add" ? s.remaining_classes + batchAmount : s.remaining_classes - batchAmount;
        await supabase.from("students").update({ remaining_classes: newRemaining }).eq("id", id);
        await supabase.from("class_logs").insert({
          student_id: id,
          type: batchMode === "add" ? "add" : "deduct",
          amount: batchAmount,
          note: batchNote.trim() || (batchMode === "add" ? "\u6279\u91cf\u589e\u52a0" : "\u6279\u91cf\u6263\u51cf"),
          device,
        });
      }
    }
    setSelected(new Set());
    setBatchMode(null);
    setBatchAmount(1);
    setBatchNote("");
    await fetchStudents();
    setBatchProcessing(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 mt-4">
        <h1 className="text-2xl font-bold">\u5b66\u5458\u5217\u8868</h1>
        <div className="flex gap-2 flex-wrap">
          {selected.size > 0 && (
            <>
              <button onClick={() => { setBatchMode("add"); setBatchAmount(1); }} className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm">\u6279\u91cf\u589e\u52a0</button>
              <button onClick={() => { setBatchMode("deduct"); setBatchAmount(1); }} className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm">\u6279\u91cf\u6263\u51cf</button>
              <button onClick={() => { setBatchMode("delete"); }} className="bg-red-500 text-white px-3 py-2 rounded-lg text-sm">\u6279\u91cf\u5220\u9664</button>
            </>
          )}
          <button onClick={() => setBatchMode("addStudent")} className="bg-purple-600 text-white px-3 py-2 rounded-lg text-sm">\u6279\u91cf\u6dfb\u52a0\u5b66\u5458</button>
          <Link href="/students/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">+ \u6dfb\u52a0\u5b66\u5458</Link>
        </div>
      </div>

      <input type="text" placeholder="\u641c\u7d22\u59d3\u540d\u6216\u624b\u673a\u53f7..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500" />

      {!loading && filtered.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} />
          <span className="text-sm text-gray-600">\u5168\u9009 {selected.size > 0 && ("(\u5df2\u9009 " + selected.size + " \u4eba)")}</span>
        </div>
      )}

      {batchMode === "addStudent" && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">\u6279\u91cf\u6dfb\u52a0\u5b66\u5458</h3>
          <div className="space-y-3 mb-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">\u59d3\u540d\uff08\u6bcf\u884c\u4e00\u4e2a\u6216\u7528\u9017\u53f7\u5206\u9694\uff09</label>
              <textarea value={bulkNames} onChange={(e) => setBulkNames(e.target.value)} rows={4} className="w-full p-2 border rounded" placeholder="\u5f20\u4e09\n\u674e\u56db\n\u738b\u4e94" />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">\u624b\u673a\u53f7\uff08\u53ef\u9009\uff0c\u9002\u7528\u4e8e\u6240\u6709\u4eba\uff09</label>
                <input type="tel" value={bulkPhone} onChange={(e) => setBulkPhone(e.target.value)} className="w-full p-2 border rounded" />
              </div>
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">\u8bfe\u7a0b\u6b21\u6570</label>
                <input type="number" min="0" value={bulkClasses} onChange={(e) => setBulkClasses(parseInt(e.target.value) || 0)} className="w-full p-2 border rounded" />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleBatchAddStudents} disabled={batchProcessing} className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-50">{batchProcessing ? "\u6dfb\u52a0\u4e2d..." : "\u786e\u8ba4\u6dfb\u52a0"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">\u53d6\u6d88</button>
          </div>
        </div>
      )}

      {batchMode && batchMode !== "delete" && batchMode !== "addStudent" && (
        <div className={"border rounded-lg p-4 mb-4 " + (batchMode === "add" ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200")}>
          <h3 className="font-semibold mb-2">{batchMode === "add" ? "\u6279\u91cf\u589e\u52a0" : "\u6279\u91cf\u6263\u51cf"} - \u5df2\u9009 {selected.size} \u4eba</h3>
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">\u6b21\u6570</label>
              <input type="number" min="1" value={batchAmount} onChange={(e) => setBatchAmount(Math.max(1, parseInt(e.target.value) || 1))} className="w-full p-2 border rounded" />
            </div>
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">\u5907\u6ce8</label>
              <input type="text" value={batchNote} onChange={(e) => setBatchNote(e.target.value)} placeholder="\u53ef\u9009" className="w-full p-2 border rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleBatch} disabled={batchProcessing} className={"px-4 py-2 rounded text-white disabled:opacity-50 " + (batchMode === "add" ? "bg-green-600 hover:bg-green-700" : "bg-orange-500 hover:bg-orange-600")}>{batchProcessing ? "\u5904\u7406\u4e2d..." : "\u786e\u8ba4"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">\u53d6\u6d88</button>
          </div>
        </div>
      )}

      {batchMode === "delete" && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">\u6279\u91cf\u5220\u9664 - \u5df2\u9009 {selected.size} \u4eba</h3>
          <p className="text-sm text-red-600 mb-3">\u6b64\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500\uff0c\u6240\u6709\u8bb0\u5f55\u5c06\u4e00\u5e76\u5220\u9664\u3002</p>
          <div className="flex gap-2">
            <button onClick={handleBatch} disabled={batchProcessing} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 disabled:opacity-50">{batchProcessing ? "\u5220\u9664\u4e2d..." : "\u786e\u8ba4\u5220\u9664"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">\u53d6\u6d88</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-center text-gray-500 py-8">\u52a0\u8f7d\u4e2d...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-8">{search ? "\u6ca1\u6709\u627e\u5230\u5339\u914d\u7684\u5b66\u5458" : "\u6682\u65e0\u5b66\u5458\uff0c\u70b9\u51fb\u4e0a\u65b9\u6309\u94ae\u6dfb\u52a0"}</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((student) => (
            <div key={student.id} className="flex items-center gap-3 bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <input type="checkbox" checked={selected.has(student.id)} onChange={() => toggleSelect(student.id)} />
              <Link href={"/students/" + student.id} className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-lg">{student.name}</p>
                    {student.phone && <p className="text-gray-500 text-sm">{student.phone}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-600">{student.remaining_classes}</p>
                    <p className="text-xs text-gray-500">\u5269\u4f59\u8bfe\u7a0b</p>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
