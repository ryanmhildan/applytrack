import { describe, expect, it } from "vitest";
import { isFetchableUrl, isPrivateAddress } from "./net";

describe("SSRF guard", () => {
  it("rejects loopback, LAN, link-local and metadata addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["::1", "::", "fc00::1", "fd12::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "64:ff9b::192.168.0.1", "[::1]"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
  });

  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "172.32.0.1", "104.16.0.1", "2606:4700::1111", "::ffff:8.8.8.8"]) {
      expect(isPrivateAddress(ip), ip).toBe(false);
    }
  });

  it("treats anything unparseable as private", () => {
    expect(isPrivateAddress("not-an-ip")).toBe(true);
    expect(isPrivateAddress("999.1.1.1")).toBe(true);
  });

  it("only accepts http(s) URLs on default ports without credentials or local hosts", () => {
    expect(isFetchableUrl("https://glints.com/id/opportunities/jobs/1")?.hostname).toBe("glints.com");
    expect(isFetchableUrl("  http://example.com:80/a ")).not.toBeNull();
    for (const bad of [
      "javascript:alert(1)",
      "file:///etc/passwd",
      "ftp://example.com",
      "https://example.com:8080/",
      "https://user:pass@example.com/",
      "http://localhost:3000/",
      "http://app.localhost/",
      "http://printer.local/",
      "http://127.0.0.1/",
      "http://[::1]/",
      "http://169.254.169.254/latest/meta-data",
      "not a url",
    ]) {
      expect(isFetchableUrl(bad), bad).toBeNull();
    }
  });
});
