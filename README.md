# 游泳池学员管理系统

管理游泳池学员课程的 Web 应用。

## 功能

- 添加/删除学员
- 增加/扣减课程次数（带备注）
- 查看每个学员的操作记录历史
- 按姓名/手机号搜索

## 上线步骤

### 1. 创建 Supabase 数据库（免费）

1. 打开 https://supabase.com 注册账号
2. 点击 "New Project" 创建项目
3. 进入项目后，点击左侧 SQL Editor
4. 粘贴 `schema.sql` 中的内容并执行

### 2. 获取 API 密钥

1. 在 Supabase 项目中，进入 Settings > API
2. 复制 "Project URL" 和 "anon public" key

### 3. 配置环境变量

编辑 `.env.local` 文件，填入你的 Supabase 信息：

```
NEXT_PUBLIC_SUPABASE_URL=https://你的项目ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon key
```

### 4. 部署到 Vercel（免费）

1. 把代码推到 GitHub
2. 打开 https://vercel.com 注册账号
3. 点击 "Import Project" 导入你的 GitHub 仓库
4. 在 Environment Variables 中添加上面的两个环境变量
5. 点击 Deploy

部署完成后会给你一个网址，手机和电脑都可以访问。

## 本地开发

```bash
npm install
npm run dev
```

打开 http://localhost:3000