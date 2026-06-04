"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Student } from "@/lib/types";
import Link from "next/link";

export default function Home() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showBatch, setShowBatch] = useState(false);
  const [batchAmount, setBatchAmount] = useState(1);
  const [batchNote, setBatchNote] = useState("");
  const [batchProcessing, setBatchProcessing] = useState(false);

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
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((s) => s.id)));
    }
  }

  async function handleBatchDeduct() {
    if (selected.size === 0 || batchAmount <= 0) return;
    const targets = students.filter((s) => selected.has(s.id));
    const insufficient = targets.filter((s) => s.remaining_classes < batchAmount);
    if (insufficient.length > 0) {
      alert("以下学员剩余课程不足：" + insufficient.map((s) => s.name).join(", "));
      return;
    }
    setBatchProcessing(true);
    for (const s of targets) {
      await supabase.from("students").update({ remaining_classes: s.remaining_classes - batchAmount }).eq("id", s.id);
      await supabase.from("class_logs").insert({
        student_id: s.id,
        type: "deduct",
        amount: batchAmount,
        note: batchNote.trim() || "批量扣减",
      });
    }
    setSelected(new Set());
    setShowBatch(false);
    setBatchAmount(1);
    setBatchNote("");
    await fetchStudents();
    setBatchProcessing(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 mt-4">
        <h1 className="text-2xl font-bold">学员列表</h1>
        <div className="flex gap-2">
          {selected.size > 0 && (
            <button
              onClick={() => setShowBatch(true)}
              className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600"
            >
              批量扣减 ({selected.size})
            </button>
          )}
          <Link href="/students/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            + 添加学员
          </Link>
        </div>
      </div>

      <input
        type="text"
        placeholder="搜索姓名或手机号..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {!loading && filtered.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} />
          <span className="text-sm text-gray-600">全选</span>
        </div>
      )}

      {showBatch && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">批量扣减 - 已选 {selected.size} 人</h3>
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">扣减次数</label>
              <input type="number" min="1" value={batchAmount} onChange={(e) => setBatchAmount(Math.max(1, parseInt(e.target.value) || 1))} className="w-full p-2 border rounded" />
            </div>
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">备注</label>
              <input type="text" value={batchNote} onChange={(e) => setBatchNote(e.target.value)} placeholder="可选" className="w-full p-2 border rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleBatchDeduct} disabled={batchProcessing} className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600 disabled:opacity-50">
              {batchProcessing ? "处理中..." : "确认扣减"}
            </button>
            <button onClick={() => setShowBatch(false)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300">
              取消
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-center text-gray-500 py-8">加载中...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-8">
          {search ? "没有找到匹配的学员" : "暂无学员，点击上方按钮添加"}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((student) => (
            <div key={student.id} className="flex items-center gap-3 bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <input type="checkbox" checked={selected.has(student.id)} onChange={() => toggleSelect(student.id)} />
              <Link href={`/students/${student.id}`} className="flex-1">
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
