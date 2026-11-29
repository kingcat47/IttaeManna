import type { Slot } from "../../src/features/demand/model";

const adult = "성인남여";
const adultAndYouth = "성인남여및청소년";
const youth = "청소년";
const preschool = "유아";
const women = "성인여성";

type SampleResponse = [
  category: string,
  audience: string,
  days: string,
  time: string,
  endTime: string,
  people: number,
];

// Hypothetical availability for a demo, based on the program types in the course catalog.
const sampleResponses: SampleResponse[] = [
  // Weekend skating for working adults and families, with some after-school demand.
  ["스케이트", adult, "토", "13:30", "14:30", 4],
  ["스케이트", adult, "토", "14:00", "15:00", 11],
  ["스케이트", adult, "토", "14:30", "15:30", 7],
  ["스케이트", adult, "일", "13:30", "15:00", 6],
  ["스케이트", adult, "수,금", "18:30", "19:30", 5],
  ["스케이트", youth, "화,목", "16:30", "17:30", 5],
  ["스케이트", youth, "토", "10:00", "11:30", 7],
  ["스케이트", preschool, "토", "11:00", "12:00", 5],
  ["스케이트", preschool, "일", "10:30", "11:30", 6],

  // Before work, after school and after work are distinct swimming peaks.
  ["수영", adultAndYouth, "월,수,금", "06:30", "07:30", 6],
  ["수영", adultAndYouth, "화,목", "19:00", "20:00", 12],
  ["수영", adultAndYouth, "화,목", "19:30", "20:30", 9],
  ["수영", adultAndYouth, "월,수,금", "20:00", "21:00", 8],
  ["수영", adultAndYouth, "토", "09:00", "10:30", 7],
  ["수영", youth, "월,수,금", "16:30", "17:30", 8],
  ["수영", youth, "화,목", "17:30", "18:30", 5],
  ["수영", youth, "토", "10:00", "11:00", 9],
  ["수영", youth, "토", "10:30", "11:30", 6],

  // Golf and badminton include longer periods that overlap by an hour.
  ["골프", adult, "화,목", "18:30", "20:30", 7],
  ["골프", adult, "화,목", "19:00", "21:00", 5],
  ["골프", adult, "토", "09:00", "11:00", 9],
  ["골프", adult, "토", "10:00", "12:00", 6],
  ["골프", adult, "일", "14:00", "16:30", 4],
  ["배드민턴", adult, "월,수,금", "19:30", "21:00", 7],
  ["배드민턴", adult, "화,목", "20:00", "21:30", 4],
  ["배드민턴", adult, "토", "10:00", "12:00", 8],
  ["배드민턴", adult, "토", "11:00", "12:30", 4],
  ["배드민턴", youth, "화,목", "17:30", "19:00", 5],
  ["배드민턴", youth, "토", "14:30", "16:00", 3],

  ["요가", adult, "월,수,금", "08:30", "09:30", 5],
  ["요가", adult, "화,목", "18:30", "19:30", 7],
  ["요가", adult, "화,목", "19:00", "20:00", 8],
  ["요가", adult, "월,수,금", "20:30", "21:30", 3],
  ["요가", adult, "토", "09:30", "10:30", 6],
  ["농구", women, "화,목", "19:30", "21:00", 6],
  ["농구", women, "토", "16:00", "17:30", 4],
  ["농구", youth, "토", "11:00", "12:30", 8],
  ["농구", youth, "일", "13:30", "15:00", 5],
  ["검도", youth, "화,목", "17:00", "18:00", 4],
  ["검도", youth, "화,목", "17:30", "18:30", 5],
  ["검도", adultAndYouth, "목,금", "19:30", "21:00", 6],
  ["검도", adultAndYouth, "토", "10:30", "11:30", 3],

  ["다이어트댄스", adult, "화,목", "19:30", "20:30", 5],
  ["다이어트댄스", adult, "토", "10:30", "11:30", 3],
  ["댄스로빅", adult, "월,수,금", "08:00", "09:00", 4],
  ["댄스스포츠", adult, "토", "14:00", "15:30", 5],
  ["댄스핏", adult, "화,목", "19:30", "20:30", 6],
  ["라인댄스", adult, "화,목", "10:00", "11:00", 5],
  ["라인댄스", adult, "토", "11:30", "12:30", 2],
  ["매쉬업다이어트", adultAndYouth, "월,수", "19:00", "20:00", 4],
  ["발레", youth, "토", "10:00", "11:00", 6],
  ["발레핏", women, "화,목", "19:30", "20:30", 5],
  ["방송댄스", youth, "토", "11:00", "12:00", 6],
  ["방송댄스", youth, "수,금", "17:30", "18:30", 3],
  ["생존수영", youth, "토", "10:30", "11:30", 7],
  ["성장스트레칭", youth, "월,수", "17:30", "18:30", 4],
  ["스피닝바이크", adult, "화,목", "20:30", "21:30", 6],
  ["스피닝바이크", adultAndYouth, "토", "10:00", "11:00", 4],
  ["아쿠아로빅", adult, "월,수,금", "10:30", "11:30", 6],
  ["아쿠아로빅", adult, "화,목", "14:30", "15:30", 3],
  ["아쿠아워킹", adult, "화,목", "11:00", "12:00", 4],
  ["에어로빅", adult, "월,수,금", "09:30", "10:30", 4],
  ["줌바댄스", adult, "화,목", "19:00", "20:00", 7],
  ["줌바댄스", adult, "토", "10:30", "11:30", 3],
  ["탁구", adult, "화,목", "19:00", "20:30", 6],
  ["탁구", youth, "토", "14:00", "15:30", 5],
  ["필라테스", adultAndYouth, "월,수,금", "18:30", "19:30", 7],
  ["필라테스", adultAndYouth, "토", "10:00", "11:00", 8],
  ["헬스", adult, "월,수,금", "19:00", "21:00", 7],
  ["헬스", adultAndYouth, "토,일", "10:30", "12:00", 5],
  ["헬스", youth, "토", "14:00", "15:30", 3],
  ["Advanced HIIT", adultAndYouth, "화,목", "19:30", "20:30", 5],
];

export function mockDemandAccounts(): Record<string, Slot[]> {
  const accounts: Record<string, Slot[]> = {};
  let nextAccount = 1;

  for (const [category, audience, days, time, endTime, people] of sampleResponses) {
    for (let person = 0; person < people; person++) {
      accounts[`mock-${nextAccount++}`] = [{ category, audience, days, time, endTime }];
    }
  }

  return accounts;
}
