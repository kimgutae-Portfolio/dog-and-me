import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { heroes, questions, quizResult } from "../app/quiz/quiz.ts";
import { customerPath } from "../app/lib/i18n/locale.ts";
import { isAnalyticsPath } from "../app/lib/analytics-config.ts";

test("quiz offers all four characters on every page in both languages", () => {
  assert.equal(questions.length, 5);
  for (const q of questions) {
    assert.ok(q.ja && q.en);
    assert.ok(existsSync("public/film/moka/" + q.picture + ".webp"));
    assert.deepEqual(q.options.map(([hero]) => hero).sort(), Object.keys(heroes).sort());
    for (const [, ja, en] of q.options) assert.ok(ja && en);
  }
  for (const hero of Object.values(heroes)) assert.ok(existsSync("public" + hero.image));
  for (const locale of ["ja", "en"]) {
    const path = customerPath(locale, "/quiz");
    assert.equal(path, locale === "ja" ? "/quiz" : "/en/quiz");
    assert.ok(isAnalyticsPath(path));
    assert.ok(!isAnalyticsPath(path + "-customer"));
    assert.ok(!isAnalyticsPath(path + "/private"));
  }
});

test("all 1,024 quiz paths select a most frequent hero, with no tie bias toward any character", () => {
  const totals = Object.fromEntries(Object.keys(heroes).map(id => [id, 0]));
  const visit = answers => {
    const result = quizResult(answers);
    if (answers.length < questions.length) {
      assert.equal(result, null);
      for (const [id] of questions[answers.length].options) visit([...answers, id]);
      return;
    }
    const counts = answers.map(hero => answers.filter(choice => choice === hero).length);
    assert.equal(result, answers[counts.indexOf(Math.max(...counts))]);
    totals[result]++;
  };
  visit([]);
  assert.deepEqual(Object.values(totals), [256, 256, 256, 256]);
});
