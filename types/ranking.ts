export type AverageRanking = {
  zodiacSign: string;
  averageScore: number;
  count: number;
};

export type DailyZodiacAverage = {
  date: string;
  zodiacSign: string;
  averageScore: number;
  count: number;
};

export type MonthlyStats = {
  averageScore: number | null;
  bestScore: number | null;
  count: number;
};
