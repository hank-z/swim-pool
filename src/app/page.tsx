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
          student_id: data.id, type: "add", amount: bulkClasses, note: "初始课程", device,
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
      if (!confirm("确定删除选中的 " + selected.size + " 个学员吗？")) return;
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
          alert("以下学员剩余课程不足：" + insufficient.map((s) => s.name).join(", "));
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
          note: batchNote.trim() || (batchMode === "add" ? "批量增加" : "批量扣减"),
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
        <h1 className="text-2xl font-bold">学员列表</h1>
        <div className="flex gap-2 flex-wrap">
          {selected.size > 0 && (
            <>
              <button onClick={() => { setBatchMode("add"); setBatchAmount(1); }} className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm">批量增加</button>
              <button onClick={() => { setBatchMode("deduct"); setBatchAmount(1); }} className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm">批量扣减</button>
              <button onClick={() => { setBatchMode("delete"); }} className="bg-red-500 text-white px-3 py-2 rounded-lg text-sm">批量删除</button>
            </>
          )}
          <button onClick={() => setBatchMode("addStudent")} className="bg-purple-600 text-white px-3 py-2 rounded-lg text-sm">批量添加学员</button>
          <Link href="/students/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">+ 添加学员</Link>
        </div>
      </div>

      <input type="text" placeholder="搜索姓名或手机号..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500" />

      {!loading && filtered.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} />
          <span className="text-sm text-gray-600">全选 {selected.size > 0 && ("(已选 " + selected.size + " 人)")}</span>
        </div>
      )}

      {batchMode === "addStudent" && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">批量添加学员</h3>
          <div className="space-y-3 mb-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">姓名（每行一个或用逗号分隔）</label>
              <textarea value={bulkNames} onChange={(e) => setBulkNames(e.target.value)} rows={4} className="w-full p-2 border rounded" placeholder="张三\n李四\n王五" />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">手机号（可选，适用于所有人）</label>
                <input type="tel" value={bulkPhone} onChange={(e) => setBulkPhone(e.target.value)} className="w-full p-2 border rounded" />
              </div>
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">课程次数</label>
                <input type="number" min="0" value={bulkClasses} onChange={(e) => setBulkClasses(parseInt(e.target.value) || 0)} className="w-full p-2 border rounded" />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleBatchAddStudents} disabled={batchProcessing} className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-50">{batchProcessing ? "添加中..." : "确认添加"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">取消</button>
          </div>
        </div>
      )}

      {batchMode && batchMode !== "delete" && batchMode !== "addStudent" && (
        <div className={"border rounded-lg p-4 mb-4 " + (batchMode === "add" ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200")}>
          <h3 className="font-semibold mb-2">{batchMode === "add" ? "批量增加" : "批量扣减"} - 已选 {selected.size} 人</h3>
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">次数</label>
              <input type="number" min="1" value={batchAmount} onChange={(e) => setBatchAmount(Math.max(1, parseInt(e.target.value) || 1))} className="w-full p-2 border rounded" />
            </div>
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">备注</label>
              <input type="text" value={batchNote} onChange={(e) => setBatchNote(e.target.value)} placeholder="可选" className="w-full p-2 border rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleBatch} disabled={batchProcessing} className={"px-4 py-2 rounded text-white disabled:opacity-50 " + (batchMode === "add" ? "bg-green-600 hover:bg-green-700" : "bg-orange-500 hover:bg-orange-600")}>{batchProcessing ? "处理中..." : "确认"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">取消</button>
          </div>
        </div>
      )}

      {batchMode === "delete" && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">批量删除 - 已选 {selected.size} 人</h3>
          <p className="text-sm text-red-600 mb-3">此操作不可撤销，所有记录将一并删除。</p>
          <div className="flex gap-2">
            <button onClick={handleBatch} disabled={batchProcessing} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 disabled:opacity-50">{batchProcessing ? "删除中..." : "确认删除"}</button>
            <button onClick={() => setBatchMode(null)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">取消</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-center text-gray-500 py-8">加载中...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-8">{search ? "没有找到匹配的学员" : "暂无学员，点击上方按钮添加"}</p>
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
                    <p className="text-xs text-gray-500">剩余课程</p>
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
