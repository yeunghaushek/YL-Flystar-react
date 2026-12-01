import Head from "next/head";

import { Header } from "@/components/header";
import HomeworkApp from "@/homework/HomeworkApp";
import styles from "@/styles/HomeworkBoard.module.scss";

export default function HomeworkBoardPage() {
  return (
    <>
      <Head>
        <title>斗數排盤練習 | 星軌堂</title>
        <meta
          name="description"
          content="紫微斗數排盤練習板：紫微起盤、吉化串連、凶化串連自由拖放練習。"
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://yl-flystar.pro/homework" />
        <meta property="og:title" content="斗數排盤練習 | 星軌堂" />
        <meta
          property="og:description"
          content="紫微斗數排盤練習板：紫微起盤、吉化串連、凶化串連自由拖放練習。"
        />
        <meta property="og:image" content="https://yl-flystar.pro/og.png" />
        <meta property="og:site_name" content="星軌堂" />
        <link rel="canonical" href="https://yl-flystar.pro/homework" />
      </Head>

      <Header alwaysShow />

      <div className={styles.shell}>
        <HomeworkApp />
      </div>
    </>
  );
}
