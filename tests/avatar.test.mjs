import assert from "node:assert/strict";
import test from "node:test";
import { avatarPixelRatio } from "../src/lib/avatar.ts";

test("chapter navigation and inspection never ratchet down avatar detail", () => {
  for (const [w,h,dpr,light] of [[821,900,1,false],[390,439,2,true]]) {
    const initial = avatarPixelRatio(w,h,dpr,light,false);
    assert.ok(initial >= dpr);
    for (let i = 0; i < 12; i++) {
      avatarPixelRatio(w * .74,h * .9,dpr,light,false);
      assert.ok(avatarPixelRatio(w,h,dpr,light,true) >= initial);
      assert.equal(avatarPixelRatio(w,h,dpr,light,false),initial);
    }
  }
});

test("large inspection windows are capped and phone screens use high density", () => {
  for (const [w,h,dpr,light,cap] of [[3840,2160,2,false,4000000],[1080,2400,3,true,2400000]]) {
    const ratio = avatarPixelRatio(w,h,dpr,light,true);
    assert.ok(Math.floor(w*ratio) * Math.floor(h*ratio) <= cap);
  }
  assert.equal(avatarPixelRatio(390,844,3,true,true),2.25);
});
