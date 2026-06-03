export interface Student {
  id: string;
  name: string;
  phone: string;
  remaining_classes: number;
  created_at: string;
}

export interface ClassLog {
  id: string;
  student_id: string;
  type: "add" | "deduct";
  amount: number;
  note: string;
  created_at: string;
}