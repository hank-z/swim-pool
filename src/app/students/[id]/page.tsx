"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Student, ClassLog } from "@/lib/types";

function getDevice() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) {
    const match = ua.match(/Android.*;\s*(.*?)\s*Build/);
    return match ? match[1] : "Android";
  }
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "\u672a\u77e5\u8bbe\u5907";
}

export default function StudentDetail() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [logs, setLogs] = useState<ClassLog[]>([]);
  const [amount, setAmount] = useState(1);
  const [note, setNote] = useState("");
  const [operating, setOperating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [id]);

  async function fetchData() {
    setLoading(true);
    const { data: s } = await supabase.from("students").select("*").eq("id", id).single();
    setStudent(s);
    const { data: l } = await supabase
      .from("class_logs")
      .select("*")
      .eq("student_id", id)
      .order("created_at", { ascending: false });
    setLogs(l || []);
    setLoading(false);
  }

  async function handleOperation(type: "add" | "deduct") {
    if (!student || amount <= 0) return;
    if (type === "deduct" && amount > student.remaining_classes) {
      alert("扣减次数不能超过剩余课程数");
      return;
    }
    setOperating(true);

    const newRemaining =
      type === "add"
        ? student.remaining_classes + amount
        : student.remaining_classes - amount;

    await supabase.from("students").update({ remaining_classes: newRemaining }).eq("id", id);
    await supabase.from("class_logs").insert({
      student_id: id,
      type,
      amount,
      note: note.trim() || (type === "add" ? "增加课程" : "扣减课程"),
    });

    setAmount(1);
    setNote("");
    await fetchData();
    setOperating(false);
  }

  async function handleDelete() {
    if (!confirm("确定要删除该学员吗？所有记录将一并删除。")) return;
    await supabase.from("students").delete().eq("id", id);
    router.push("/");
  }

  if (loading) return <p className="text-center text-gray-500 py-8">加载中...</p>;
  if (!student) return <p className="text-center text-gray-500 py-8">学员不存在</p>;

  return (
    <div className="mt-4 space-y-6">
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">{student.name}</h1>
            {student.phone && <p className="text-gray-500 mt-1">{"\ud83d\udcde"} {student.phone}</p>}
            <p className="text-xs text-gray-400 mt-1">
              创建于 {new Date(student.created_at).toLocaleDateString("zh-CN")}
            </p>
          </div>
          <button onClick={handleDelete} className="text-red-500 text-sm hover:underline">
            删除学员
          </button>
        </div>
        <div className="mt-4 text-center">
          <p className="text-5xl font-bold text-blue-600">{student.remaining_classes}</p>
          <p className="text-gray-500 mt-1">剩余课程次数</p>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold mb-4">课程操作</h2>
        <div className="flex gap-3 mb-3">
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">次数</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">备注</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="可选"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => handleOperation("add")}
            disabled={operating}
            className="flex-1 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 text-lg font-semibold"
          >
            + 增加课程
          </button>
          <button
            onClick={() => handleOperation("deduct")}
            disabled={operating}
            className="flex-1 bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 disabled:opacity-50 text-lg font-semibold"
          >
            - 扣减课程
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold mb-4">操作记录</h2>
        {logs.length === 0 ? (
          <p className="text-gray-400 text-center py-4">暂无记录</p>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      log.type === "add"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {log.type === "add" ? "增加" : "扣减"}
                  </span>
                  <span className="ml-2 font-semibold">
                    {log.type === "add" ? "+" : "-"}{log.amount} 次
                  </span>
                  {log.note && <span className="ml-2 text-gray-500 text-sm">{log.note}</span>}{(log as any).device && <span className="ml-1 text-xs text-gray-400">({(log as any).device})</span>}
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(log.created_at).toLocaleString("zh-CN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => router.push("/")}
        className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300"
      >
        返回列表
      </button>
    </div>
  );
}