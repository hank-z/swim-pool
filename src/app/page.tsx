"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Student } from "@/lib/types";
import Link from "next/link";

export default function Home() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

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

  return (
    <div>
      <div className="flex items-center justify-between mb-4 mt-4">
        <h1 className="text-2xl font-bold">学员列表</h1>
        <Link href="/students/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          + 添加学员
        </Link>
      </div>

      <input
        type="text"
        placeholder="搜索姓名或手机号..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {loading ? (
        <p className="text-center text-gray-500 py-8">加载中...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-8">
          {search ? "没有找到匹配的学员" : "暂无学员，点击上方按钮添加"}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((student) => (
            <Link
              key={student.id}
              href={`/students/${student.id}`}
              className="block bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
            >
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
          ))}
        </div>
      )}
    </div>
  );
}
