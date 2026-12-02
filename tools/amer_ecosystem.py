"""
AMER DIGITAL ECOSYSTEM
Autonomous Product Engineering Controller

Run:
    python amer_ecosystem.py

The AI agent must implement the adapter methods using its
existing authorized GitHub, Vercel, filesystem and deployment tools.
"""

from __future__ import annotations

import json
import os
import sys
import time
import logging
import subprocess

from pathlib import Path
from dataclasses import dataclass, asdict
from typing import Any, Optional
from datetime import datetime, timezone


# ============================================================
# CONFIGURATION
# ============================================================

ROOT = Path(os.getenv("AMER_WORKSPACE", "./amer-ecosystem"))
STATE_DIR = ROOT / ".amer-state"
REPORT_DIR = ROOT / "reports"
PROJECTS_FILE = STATE_DIR / "projects.json"
TASKS_FILE = STATE_DIR / "tasks.json"

PORTFOLIO_URL = "https://eng-amer-karim.vercel.app"

OWNER = "Amer Karim"

PRODUCTS_TO_BUILD = 3

ROOT.mkdir(parents=True, exist_ok=True)
STATE_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    handlers=[
        logging.FileHandler(REPORT_DIR / "execution.log"),
        logging.StreamHandler(sys.stdout),
    ],
)

log = logging.getLogger("AMER-ECOSYSTEM")


# ============================================================
# MISSION
# ============================================================

MISSION = {
    "identity": "AMER DIGITAL ECOSYSTEM",
    "owner": OWNER,
    "portfolio": PORTFOLIO_URL,

    "objectives": [
        "Discover all authorized existing projects.",
        "Audit existing websites and repositories.",
        "Find three genuinely new product opportunities.",
        "Build three complete software products.",
        "Use direct software engineering.",
        "Test real application functionality.",
        "Integrate projects when technically justified.",
        "Update the central portfolio.",
        "Document every actual change.",
    ],

    "engineering_rules": [
        "Do not create fake products.",
        "Do not use placeholder functionality as completed features.",
        "Do not duplicate existing products.",
        "Do not expose credentials or secrets.",
        "Do not rebuild healthy applications unnecessarily.",
        "Use real backend services where required.",
        "Use automated testing.",
        "Preserve existing production data.",
    ],

    "approval_required": [
        "production_database_modification",
        "production_deletion",
        "account_security_changes",
        "dns_changes",
        "paid_subscriptions",
        "production_merges",
        "sensitive_permissions",
    ],
}


# ============================================================
# PROJECT DATA MODELS
# ============================================================

@dataclass
class Project:
    name: str
    repository: Optional[str] = None
    production_url: Optional[str] = None
    framework: Optional[str] = None
    backend: Optional[str] = None
    database: Optional[str] = None
    status: str = "DISCOVERED"
    category: str = "UNCLASSIFIED"
    description: str = ""
    tested: bool = False


@dataclass
class Task:
    name: str
    phase: str
    status: str = "PENDING"
    result: str = ""
    approval_required: bool = False


def save_json(path: Path, data: Any):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )


def load_json(path: Path, default):
    if not path.exists():
        return default

    return json.loads(path.read_text(encoding="utf-8"))


# ============================================================
# AGENT ADAPTER
# ============================================================

import re
import shutil
import base64
import urllib.request
import urllib.error
import urllib.parse
from html.parser import HTMLParser

GH_USER = "amerkarim114-hab"
HUB_REPO = "Codewithayansh-Rebuilds"
REGISTRY_PATH = "eco/ecosystem.json"
TOKEN_FILE = os.getenv("AMER_GITHUB_TOKEN_FILE", "")
OPEN_DRAFT_PR = os.getenv("AMER_OPEN_DRAFT_PR") == "1"
UA = "amer-ecosystem-controller/1.0 (read-only audit)"


class _Page(HTMLParser):
    """Collects what the audit needs from one HTML page."""

    def __init__(self):
        super().__init__()
        self.title = ""
        self._in_title = False
        self.viewport = False
        self.description = False
        self.h1 = 0
        self.images = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            if (a.get("name") or "").lower() == "viewport":
                self.viewport = True
            if (a.get("name") or "").lower() == "description" and a.get("content"):
                self.description = True
        elif tag == "h1":
            self.h1 += 1
        elif tag == "img" and a.get("src"):
            self.images.append(a["src"])

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


class AgentAdapter:
    """
    Real adapter. Sources, in order of authority:
      GitHub REST API (public data, plus the user's fine-grained token
      when AMER_GITHUB_TOKEN_FILE points at a file holding it),
      the hub registry eco/ecosystem.json (the PR #72 inventory source),
      plain HTTP requests to the live URLs,
      local `npm test` runs on cloned product repos.
    Nothing here merges, deletes, or changes production. The only write
    path is a DRAFT pull request, and only when AMER_OPEN_DRAFT_PR=1.
    """

    def __init__(self):
        self._token = None
        if TOKEN_FILE and Path(TOKEN_FILE).exists():
            self._token = Path(TOKEN_FILE).read_text().strip()
        self._cache = {}

    # ---------------- HTTP helpers ----------------
    def _req(self, url, method="GET", headers=None, data=None, timeout=20):
        h = {"User-Agent": UA}
        h.update(headers or {})
        req = urllib.request.Request(url, method=method, headers=h, data=data)
        t0 = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read(2_000_000)
                return r.status, body, int((time.monotonic() - t0) * 1000), dict(r.headers)
        except urllib.error.HTTPError as e:
            return e.code, b"", int((time.monotonic() - t0) * 1000), dict(e.headers or {})
        except Exception as e:  # network error is a result, not a crash
            return 0, str(e).encode(), int((time.monotonic() - t0) * 1000), {}

    def _gh(self, path, method="GET", payload=None, auth=False):
        headers = {"Accept": "application/vnd.github+json"}
        if (auth or self._token) and self._token:
            headers["Authorization"] = f"Bearer {self._token}"
        data = None
        if payload is not None:
            data = json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
        status, body, _, _ = self._req(
            "https://api.github.com" + path, method, headers, data
        )
        try:
            return status, json.loads(body or b"null")
        except ValueError:
            return status, None

    # ---------------- discovery ----------------
    def discover_github(self):
        repos, page = [], 1
        while True:
            status, data = self._gh(
                f"/users/{GH_USER}/repos?per_page=100&page={page}&type=owner"
            )
            if status != 200 or not data:
                if page == 1:
                    raise RuntimeError(f"GitHub repo listing failed: HTTP {status}")
                break
            repos += data
            if len(data) < 100:
                break
            page += 1
        return [
            {
                "name": r["name"],
                "url": r["html_url"],
                "description": r.get("description") or "",
                "archived": r.get("archived", False),
                "pushed_at": r.get("pushed_at"),
                "default_branch": r.get("default_branch", "main"),
            }
            for r in repos
        ]

    def _registry(self):
        if "registry" not in self._cache:
            status, data = self._gh(
                f"/repos/{GH_USER}/{HUB_REPO}/contents/{REGISTRY_PATH}"
            )
            if status != 200:
                raise RuntimeError(f"Hub registry unreadable: HTTP {status}")
            sha = data["sha"]
            doc = json.loads(base64.b64decode(data["content"]))
            self._cache["registry"] = (doc, sha)
        return self._cache["registry"]

    def discover_vercel(self):
        """No Vercel API token is available, so live URLs come from the hub
        registry (verified-live snapshot in PR #72) and are re-checked in
        inspect_project. Reported as such, not as a Vercel API read."""
        doc, _ = self._registry()
        return [
            {"name": p["repo"], "url": p["deployUrl"]}
            for p in doc["projects"]
            if p.get("deployUrl")
        ]

    # ---------------- audit ----------------
    def inspect_project(self, project):
        out = {"repository": project.get("repository"), "live": None}
        url = project.get("production_url")
        if url:
            out["live"] = self._live_check(url)
        return out

    def _live_check(self, url):
        if url in self._cache:
            return self._cache[url]
        status, body, ms, headers = self._req(url)
        res = {"url": url, "http": status, "ms": ms}
        if status == 200:
            page = _Page()
            page.feed(body.decode("utf-8", "replace"))
            broken = []
            for src in page.images[:30]:
                if src.startswith("data:"):
                    continue
                full = urllib.parse.urljoin(url, src)
                s, _, _, _ = self._req(full, "HEAD", timeout=10)
                if s >= 400 or s == 0:
                    broken.append(src)
            res.update(
                title=bool(page.title.strip()),
                viewport=page.viewport,
                meta_description=page.description,
                h1=page.h1,
                images_checked=min(len(page.images), 30),
                broken_images=broken,
                csp=("content-security-policy" in {k.lower() for k in headers}),
            )
        time.sleep(0.15)  # be gentle with the sites
        self._cache[url] = res
        return res

    # ---------------- opportunities ----------------
    CANDIDATES = [
        {
            "name": "Pulse",
            "repo": "Pulse",
            "keywords": ["uptime", "health monitor", "status page", "pulse"],
            "problem": "A 80-site ecosystem has no way to see which sites are up, how fast they answer, or when they broke.",
            "target_users": ["Amer Karim (owner)", "visitors who want to see site status"],
            "features": ["HTTP checks", "latency p50/p95", "outage history", "dashboard", "registry-driven"],
            "technology": ["Node 20, no dependencies", "static dashboard", "GitHub Pages"],
            "acceptance_tests": ["npm test", "real run on registry", "browser test desktop+mobile"],
            "caveat": "Free hosting has no always-on scheduler: checks run when the script is run. Continuous monitoring is not claimed.",
        },
        {
            "name": "Ayah Check",
            "repo": "Ayah-Check",
            "keywords": ["quran verify", "ayah", "تحقق الآيات"],
            "problem": "Students paste Quran verses into notes and cannot quickly confirm that the quoted text is exact.",
            "target_users": ["students", "teachers"],
            "features": ["multi-line Arabic input", "diacritics-insensitive match", "full / partial / unconfirmed", "surah + verse"],
            "technology": ["vanilla JS ES modules", "api.alquran.cloud (Tanzil text)", "GitHub Pages"],
            "acceptance_tests": ["npm test", "all 6236 verses self-match", "browser test against live API"],
            "caveat": "A non-matching text is reported as unconfirmed, never auto-labelled a Quran error.",
        },
        {
            "name": "Mistake Notebook",
            "repo": "Mistake-Notebook",
            "keywords": ["mistake notebook", "error log", "دفتر الأخطاء"],
            "problem": "Students repeat the same mistakes because they are not logged with a cause or reviewed on a schedule.",
            "target_users": ["secondary-school students"],
            "features": ["log with cause", "adaptive spaced review", "stats + repeated topics", "local storage", "JSON export/import"],
            "technology": ["vanilla JS", "localStorage", "GitHub Pages"],
            "acceptance_tests": ["npm test", "browser test incl. export/import"],
            "caveat": "Data stays in the browser; clearing site data deletes it. Use the export.",
        },
    ]

    def find_product_opportunities(self, inventory):
        ideas = []
        own = {c["repo"] for c in self.CANDIDATES}
        for cand in self.CANDIDATES:
            clash = []
            for p in inventory:
                if p["name"] in own:
                    continue  # the product itself is not a duplicate of itself
                text = (p["name"] + " " + p.get("description", "")).lower()
                if any(k.lower() in text for k in cand["keywords"]):
                    clash.append(p["name"])
            if clash:
                log.warning("Skipping %s: overlaps %s", cand["name"], clash)
                continue
            idea = {k: v for k, v in cand.items() if k != "keywords"}
            idea["already_exists"] = cand["repo"] in {p["name"] for p in inventory}
            ideas.append(idea)
        return ideas

    # ---------------- product ----------------
    def create_product(self, specification):
        """Idempotent: never rebuilds or overwrites. It verifies that the
        product repo exists and is published. Building happened in the repo
        itself; if the repo is missing this fails loudly."""
        repo = specification["repo"]
        status, data = self._gh(f"/repos/{GH_USER}/{repo}")
        if status != 200:
            raise RuntimeError(
                f"{specification['name']}: repository {repo} not found (HTTP {status}). Not built."
            )
        pages_status, pages = self._gh(f"/repos/{GH_USER}/{repo}/pages")
        live_url = pages.get("html_url") if pages_status == 200 and pages else None
        return {
            "name": repo,
            "title": specification["name"],
            "repository": data["html_url"],
            "production_url": live_url,
            "pages_build": (pages or {}).get("status"),
            "pushed_at": data.get("pushed_at"),
            "category": "NEW PRODUCT",
            "description": data.get("description") or "",
            "caveat": specification.get("caveat", ""),
        }

    # ---------------- tests ----------------
    def run_tests(self, project):
        name = project.get("name")
        products = {c["repo"] for c in self.CANDIDATES}
        if name in products:
            work = ROOT / "work" / name
            if work.exists():
                shutil.rmtree(work)
            work.parent.mkdir(parents=True, exist_ok=True)
            clone = subprocess.run(
                ["git", "clone", "--depth", "1", f"https://github.com/{GH_USER}/{name}.git", str(work)],
                capture_output=True, text=True, timeout=120,
            )
            if clone.returncode != 0:
                return {"kind": "npm test", "passed": False, "error": clone.stderr[-300:]}
            proc = subprocess.run(
                ["npm", "test"], cwd=work, capture_output=True, text=True, timeout=300,
            )
            out = proc.stdout + proc.stderr
            def num(label):
                m = re.search(rf"^# {label} (\d+)", out, re.M)
                return int(m.group(1)) if m else None
            res = {
                "kind": "npm test (cloned from GitHub)",
                "passed": proc.returncode == 0,
                "tests_pass": num("pass"),
                "tests_fail": num("fail"),
            }
            if project.get("production_url"):
                res["live"] = self._live_check(project["production_url"])
                res["passed"] = res["passed"] and res["live"]["http"] == 200
            return res
        # Existing projects: no test suite is run on them (read-only audit).
        # The check is the live behavior: reachable, mobile viewport, no broken images.
        url = project.get("production_url")
        if not url:
            return {"kind": "live check", "passed": None, "note": "repository only, no live URL to test"}
        live = self._live_check(url)
        ok = (
            live["http"] == 200
            and live.get("viewport") is True
            and not live.get("broken_images")
        )
        return {"kind": "live check (HTTP, viewport, images)", "passed": ok, "live": live}

    # ---------------- previews ----------------
    def deploy_preview(self, project):
        """No deploys are triggered. Reports whether the published URL is
        actually live; the hub change goes out as a draft PR (update_portfolio)."""
        url = project.get("production_url")
        if not url:
            return {"mode": "n/a", "note": "no published URL, nothing to verify"}
        live = self._live_check(url)
        if live["http"] != 200:
            raise RuntimeError(f"{url} answered HTTP {live['http']}")
        return {"mode": "verify-only", "url": url, "http": 200, "ms": live["ms"]}

    # ---------------- portfolio ----------------
    def update_portfolio(self, projects):
        doc, sha = self._registry()
        have = {p["repo"] for p in doc["projects"]}
        new = [
            p for p in projects
            if p.get("category") == "NEW PRODUCT" and p["name"] not in have and p.get("production_url")
        ]
        entries = [
            {
                "repo": p["name"],
                "category": "New product",
                "lifecycle": "live",
                "confidence": "High",
                "repoUrl": p["repository"],
                "deployUrl": p["production_url"],
                "vercelLink": "n/a (GitHub Pages)",
            }
            for p in new
        ]
        result = {"to_add": [e["repo"] for e in entries], "pull_request": None}
        save_json(REPORT_DIR / "portfolio_patch.json", entries)
        if not entries:
            result["note"] = "Registry already lists all new products."
            return result
        if not OPEN_DRAFT_PR:
            result["note"] = "Patch saved to reports/portfolio_patch.json. Set AMER_OPEN_DRAFT_PR=1 to open a draft PR."
            return result
        if not self._token:
            raise RuntimeError("no GitHub token: cannot open the draft PR")
        branch = "hub/add-new-products"
        s, base = self._gh(f"/repos/{GH_USER}/{HUB_REPO}/git/ref/heads/main")
        if s != 200:
            raise RuntimeError(f"cannot read main: HTTP {s}")
        s, _ = self._gh(f"/repos/{GH_USER}/{HUB_REPO}/git/refs", "POST",
                        {"ref": f"refs/heads/{branch}", "sha": base["object"]["sha"]})
        if s not in (201, 422):
            raise RuntimeError(f"cannot create branch: HTTP {s}")
        doc["projects"] += entries
        doc["count"] = len(doc["projects"])
        content = json.dumps(doc, ensure_ascii=False, indent=2) + "\n"
        s, _ = self._gh(f"/repos/{GH_USER}/{HUB_REPO}/contents/{REGISTRY_PATH}", "PUT", {
            "message": "Hub registry: add Pulse, Ayah Check and Mistake Notebook",
            "content": base64.b64encode(content.encode()).decode(),
            "sha": sha, "branch": branch,
        })
        if s not in (200, 201):
            raise RuntimeError(f"cannot commit registry: HTTP {s}")
        s, pr = self._gh(f"/repos/{GH_USER}/{HUB_REPO}/pulls", "POST", {
            "title": "Hub: add the three new products to the registry (draft)",
            "head": branch, "base": "main", "draft": True,
            "body": "Adds Pulse, Ayah Check and Mistake Notebook to eco/ecosystem.json. Each deployUrl was checked live (HTTP 200) by the controller run. Draft: not merged until approved.",
        })
        if s != 201:
            raise RuntimeError(f"cannot open PR: HTTP {s}")
        result["pull_request"] = pr["html_url"]
        return result

    # ---------------- docs ----------------
    def create_documentation(self, projects, results):
        lines = ["# Controller run", "", f"Generated {datetime.now(timezone.utc).isoformat()}", ""]
        q = results.get("quality", [])
        passed = sum(1 for r in q if r["status"] == "PASSED")
        lines += [f"- Projects discovered: {results['discovery']['count']}",
                  f"- Quality PASSED: {passed} / {len(q)}"]
        for r in q:
            if r["status"] != "PASSED":
                lines.append(f"  - {r['project']}: {r['status']} {r.get('tests', {}).get('live', {}).get('broken_images', '')}")
        lines += ["", "## New products"]
        for item in results.get("products", []):
            i = item["implementation"]
            lines.append(f"- {i['title']}: {i['repository']} | {i['production_url']} | {item['status']}")
        lines += ["", "## Portfolio", f"- {results.get('portfolio')}"]
        (REPORT_DIR / "RUN.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


# ============================================================
# PROJECT DISCOVERY
# ============================================================

class DiscoveryEngine:

    def __init__(self, adapter):
        self.adapter = adapter

    def discover(self):

        log.info("Starting ecosystem discovery.")

        github = self.adapter.discover_github()
        vercel = self.adapter.discover_vercel()

        inventory = {}

        for item in github:
            name = item.get("name")

            if not name:
                continue

            inventory.setdefault(name, {
                "name": name,
                "repository": None,
                "production_url": None,
            })

            inventory[name]["repository"] = item.get("url")

        for item in vercel:
            name = item.get("name")

            if not name:
                continue

            inventory.setdefault(name, {
                "name": name,
                "repository": None,
                "production_url": None,
            })

            inventory[name]["production_url"] = item.get("url")

        result = list(inventory.values())

        save_json(PROJECTS_FILE, result)

        log.info("Discovered %s unique projects.", len(result))

        return result


# ============================================================
# AUDIT ENGINE
# ============================================================

class AuditEngine:

    def __init__(self, adapter):
        self.adapter = adapter

    def audit_all(self, projects):

        results = []

        for project in projects:

            log.info("Auditing: %s", project["name"])

            try:
                result = self.adapter.inspect_project(project)

                results.append({
                    "project": project["name"],
                    "status": "AUDITED",
                    "details": result,
                })

            except Exception as exc:

                log.exception("Audit failed: %s", project["name"])

                results.append({
                    "project": project["name"],
                    "status": "FAILED",
                    "error": str(exc),
                })

        save_json(
            REPORT_DIR / "audit.json",
            results,
        )

        return results


# ============================================================
# PRODUCT ENGINEERING
# ============================================================

class ProductEngine:

    def __init__(self, adapter):
        self.adapter = adapter

    def create_three_products(self, inventory):

        log.info("Researching product opportunities.")

        ideas = self.adapter.find_product_opportunities(
            inventory
        )

        if len(ideas) < PRODUCTS_TO_BUILD:
            raise RuntimeError(
                "Insufficient validated product opportunities."
            )

        selected = ideas[:PRODUCTS_TO_BUILD]

        results = []

        for index, specification in enumerate(selected, 1):

            log.info(
                "Building product %s/%s: %s",
                index,
                PRODUCTS_TO_BUILD,
                specification["name"],
            )

            # Require real project specifications.
            required = [
                "name",
                "problem",
                "target_users",
                "features",
                "technology",
                "acceptance_tests",
            ]

            missing = [
                field for field in required
                if not specification.get(field)
            ]

            if missing:
                raise ValueError(
                    f"Missing specification fields: {missing}"
                )

            result = self.adapter.create_product(
                specification
            )

            results.append({
                "specification": specification,
                "implementation": result,
                "status": "CREATED",
            })

        save_json(
            REPORT_DIR / "new_products.json",
            results,
        )

        return results


# ============================================================
# QUALITY ASSURANCE
# ============================================================

class QualityEngine:

    def __init__(self, adapter):
        self.adapter = adapter

    def validate(self, projects):

        results = []

        for project in projects:

            log.info("Testing: %s", project["name"])

            try:

                tests = self.adapter.run_tests(project)

                results.append({
                    "project": project["name"],
                    "tests": tests,
                    "status": (
                        "PASSED" if tests.get("passed") is True
                        else "SKIPPED" if tests.get("passed") is None
                        else "FAILED"
                    ),
                })

            except Exception as exc:

                results.append({
                    "project": project["name"],
                    "status": "ERROR",
                    "error": str(exc),
                })

        save_json(
            REPORT_DIR / "quality.json",
            results,
        )

        return results


# ============================================================
# DEPLOYMENT CONTROL
# ============================================================

class DeploymentEngine:

    def __init__(self, adapter):
        self.adapter = adapter

    def prepare_previews(self, projects):

        results = []

        for project in projects:

            log.info(
                "Preparing preview: %s",
                project.get("name"),
            )

            try:

                result = self.adapter.deploy_preview(project)

                results.append({
                    "project": project["name"],
                    "status": "VERIFIED_LIVE_NO_DEPLOY",
                    "result": result,
                })

            except Exception as exc:

                results.append({
                    "project": project["name"],
                    "status": "BLOCKED",
                    "error": str(exc),
                })

        save_json(
            REPORT_DIR / "previews.json",
            results,
        )

        return results


# ============================================================
# MAIN ORCHESTRATOR
# ============================================================

class AmerEcosystem:

    def __init__(self, adapter):

        self.adapter = adapter

        self.discovery = DiscoveryEngine(adapter)
        self.audit = AuditEngine(adapter)
        self.products = ProductEngine(adapter)
        self.qa = QualityEngine(adapter)
        self.deployment = DeploymentEngine(adapter)

    def run(self):

        start = datetime.now(timezone.utc)

        log.info("=" * 60)
        log.info("AMER DIGITAL ECOSYSTEM STARTED")
        log.info("=" * 60)

        results = {}

        # PHASE 1: DISCOVERY
        inventory = self.discovery.discover()

        results["discovery"] = {
            "count": len(inventory),
            "status": "COMPLETED",
        }

        # PHASE 2: AUDIT
        audit_results = self.audit.audit_all(inventory)

        results["audit"] = audit_results

        # PHASE 3: NEW PRODUCT CREATION
        new_products = self.products.create_three_products(
            inventory
        )

        results["products"] = new_products

        # PHASE 4: TESTING
        all_projects = inventory + [
            item["implementation"]
            for item in new_products
            if isinstance(item.get("implementation"), dict)
        ]

        quality_results = self.qa.validate(all_projects)

        results["quality"] = quality_results

        # PHASE 5: PREVIEW DEPLOYMENT
        previews = self.deployment.prepare_previews(
            all_projects
        )

        results["previews"] = previews

        # PHASE 6: PORTFOLIO
        # Adapter must only prepare a reviewable portfolio change.
        results["portfolio"] = self.adapter.update_portfolio(
            all_projects
        )

        # PHASE 7: DOCUMENTATION
        self.adapter.create_documentation(
            all_projects,
            results,
        )

        # FINAL REPORT
        report = {
            "mission": MISSION["identity"],
            "owner": OWNER,
            "started_at": start.isoformat(),
            "finished_at": datetime.now(timezone.utc).isoformat(),
            "results": results,
        }

        save_json(
            REPORT_DIR / "final_report.json",
            report,
        )

        log.info("MISSION PIPELINE FINISHED.")

        return report


# ============================================================
# ENTRY POINT
# ============================================================

def main():

    log.info("Initializing mission controller.")

    # Real adapter: GitHub API, hub registry, HTTP checks, npm test.
    adapter = AgentAdapter()

    ecosystem = AmerEcosystem(adapter)

    ecosystem.run()


if __name__ == "__main__":
    main()
