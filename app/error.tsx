"use client";

import { useEffect } from "react";

export default function Error({ error, reset}: {
  error: Error;
  reset: () => void;
}) {
  // 原因調査のためにエラー内容をコンソールに出力する
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="text-center px-3 py-5">
      <h2>エラーが発生しました。</h2>

      <p>
        処理中に問題が発生しました。
        時間をおいて再度お試しください。
      </p>

      <button onClick={() => reset()}>
        再試行
      </button>
    </div>
  );
}