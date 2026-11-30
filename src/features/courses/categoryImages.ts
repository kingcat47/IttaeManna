const categoryImages = new Map(Object.entries({
  검도: "kendo",
  골프: "golf",
  농구: "basketball",
  다이어트댄스: "diet-dance",
  댄스로빅: "dance-aerobics",
  댄스스포츠: "dance-sport",
  댄스핏: "dance-fit",
  라인댄스: "line-dance",
  매쉬업다이어트: "mashup-diet",
  발레: "ballet",
  발레핏: "ballet-fit",
  방송댄스: "broadcast-dance",
  방학특강: "vacation-program",
  배드민턴: "badminton",
  생존수영: "survival-swimming",
  성장스트레칭: "stretching",
  수영: "swimming",
  스케이트: "ice-skating",
  스피닝바이크: "spinning",
  아쿠아로빅: "water-aerobics",
  아쿠아워킹: "aqua-walking",
  에어로빅: "aerobics",
  요가: "yoga",
  줌바댄스: "zumba",
  탁구: "table-tennis",
  특별강습: "special-lessons",
  필라테스: "pilates",
  헬스: "gym",
  advancedhiit: "hiit",
}));

export function getCategoryImage(category: string) {
  const image = categoryImages.get(category.replace(/\s+/g, "").toLowerCase());
  return image ? `${import.meta.env.BASE_URL}course-images/${image}.webp` : undefined;
}
