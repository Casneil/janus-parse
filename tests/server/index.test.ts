import { expect, describe, it } from "vitest";

import { janusServer } from "../../lib/server/server";

describe("janusServer()", () => {
  it("does inform user of unexpected arguments and does no work", async () => {
    //@ts-expect-error testing purposes
    await expect(() => janusServer(7)).rejects.toThrow(
      `======================================================
=> 7 recieved. String expected.
======================================================`,
    );
  });

  it("removes whitespace characters trim texts correctly", async () => {
    expect(await janusServer("foo	bar  ")).toBe("foo bar");
  });

  it("returns text nodes without tags", async () => {
    expect(await janusServer("foo bar <p>the price of emissions allowances (EUA)</p>")).toBe(
      "foo bar the price of emissions allowances (EUA)",
    );

    expect(
      await janusServer(
        `<div><p>The price of emissions allowances (EUA)</p><a href="/"> link</a></div>`,
      ),
    ).toBe("The price of emissions allowances (EUA) link");
  });

  it("returns text nodes as is.", async () => {
    expect(await janusServer("This is not a html string.")).toBe("This is not a html string.");
  });

  it("replaces tag contents with safe text by default", async () => {
    expect(
      await janusServer("<div>Original content</div>", {
        replaceTagContents: { div: "Replaced content" },
      }),
    ).toBe("Replaced content");

    expect(
      await janusServer("<div>Original content</div>", {
        replaceTagContents: { div: "<strong>Text, not markup</strong>" },
        tagsToPreserve: ["div"],
      }),
    ).toBe("<div>&lt;strong&gt;Text, not markup&lt;/strong&gt;</div>");
  });

  it("only replaces tag contents when the configured attribute matches", async () => {
    expect(
      await janusServer(
        "<main><div data-replace='true'>Replace this.</div> <div>Untouched</div><main>",
        {
          replaceTagContents: { div: "Updated." },
          replaceTagContentsWithAttrs: ["data-replace='true'"],
        },
      ),
    ).toBe("Updated. Untouched");
  });

  it("can replace tag contents with HTML", async () => {
    expect(
      await janusServer(
        "<main><div data-replace='true'>Original content.</div><div> More content</div></main>",
        {
          replaceTagContents: { div: "<strong>New strong content.</strong>" },
          replaceTagContentsAsHtml: true,
          tagsToPreserve: ["strong"],
          replaceTagContentsWithAttrs: ["data-replace='true'"],
        },
      ),
    ).toBe("<strong>New strong content.</strong> More content");
  });

  it("removes tags and content", async () => {
    expect(
      await janusServer(
        `<div><script>(function() {console.log("foo bar")})()</script><p>The price of emissions allowances (EUA)</p><a href="/"> link</a></div>`,
      ),
    ).toBe("The price of emissions allowances (EUA) link");
  });

  it("allows tags and content if removed from blacklist", async () => {
    expect(
      await janusServer(
        `<div><script>(function() {console.log('foo bar')})()</script><p>The price of emissions allowances (EUA)</p><a href="/"> link</a></div>`,
        { tagsToPreserve: ["script"] },
      ),
    ).toBe(
      "<script>(function() {console.log('foo bar')})()</script>The price of emissions allowances (EUA) link",
    );
  });

  it("allows multiple tags and content if removed from blacklist", async () => {
    expect(
      await janusServer(
        `<div><script>(function() {console.log('foo bar')})()</script><p>The price of emissions allowances (EUA)</p><a href="/"> link</a></div>`,
        { tagsToPreserve: ["script", "div"] },
      ),
    ).toBe(
      `<div><script>(function() {console.log('foo bar')})()</script><p>The price of emissions allowances (EUA)</p><a href="/"> link</a></div>`,
    );
  });

  it("preserves a single tag with matching attributes when multiple instances of the same tag is present", async () => {
    expect(
      await janusServer(
        `<div>The price of emissions <a>vehicle</a> allowances (EUA)</p><a data-foo='hello'> link</a></p></div>`,
        { preserveTagsWithAttrs: ["data-foo='hello'"], tagsToPreserve: ["a"] },
      ),
    ).toBe(`The price of emissions vehicle allowances (EUA)<a data-foo='hello'> link</a>`);
  });

  it("preserves nested tag when one of its attributes matches", async () => {
    expect(
      await janusServer(
        `The price of emissions allowances (EUA) </p>vehicles <a href='/' data-foo='hello'> link</a></p>`,
        {
          preserveTagsWithAttrs: ["data-foo='hello'"],
          tagsToPreserve: ["a"],
        },
      ),
    ).toBe(
      `The price of emissions allowances (EUA) vehicles <a href='/' data-foo='hello'> link</a>`,
    );
  });
});
