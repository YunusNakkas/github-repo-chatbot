import os
from github import Github
from github.GithubException import RateLimitExceededException, UnknownObjectException

SKIP_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".woff", ".woff2",
    ".ttf", ".eot", ".mp4", ".mp3", ".zip", ".tar", ".gz", ".pdf",
    ".lock", ".bin", ".exe", ".dll",
}

SKIP_DIRS = {"node_modules", ".git", "dist", "build", "__pycache__", ".next", "venv"}

MAX_FILE_SIZE = 500_000  # 500 KB


def load_repo_files(repo_url: str) -> list[dict]:
    """
    GitHub repo URL'inden tüm metin dosyalarını çeker.
    Her dosya için: { path, content, language } döner.
    """
    token = os.getenv("GITHUB_TOKEN")
    g = Github(token)

    owner, repo_name = _parse_url(repo_url)
    try:
        repo = g.get_repo(f"{owner}/{repo_name}")
    except UnknownObjectException:
        raise ValueError(f"Repo bulunamadı: {owner}/{repo_name}")

    files = []
    _traverse(repo, "", files)
    return files


def _parse_url(url: str) -> tuple[str, str]:
    # https://github.com/owner/repo veya owner/repo formatlarını destekle
    url = url.strip().rstrip("/")
    if url.startswith("http"):
        parts = url.split("github.com/")[-1].split("/")
    else:
        parts = url.split("/")
    if len(parts) < 2:
        raise ValueError("Geçersiz repo URL'i. Örnek: https://github.com/owner/repo")
    return parts[0], parts[1]


def _traverse(repo, path: str, files: list, depth: int = 0):
    if depth > 8:  # çok derin klasörleri atla
        return
    try:
        contents = repo.get_contents(path)
    except RateLimitExceededException:
        raise RuntimeError("GitHub API rate limit aşıldı. Biraz bekle.")

    for item in contents:
        # Atlanacak klasörler
        if item.type == "dir":
            if item.name in SKIP_DIRS:
                continue
            _traverse(repo, item.path, files, depth + 1)

        elif item.type == "file":
            ext = os.path.splitext(item.name)[1].lower()
            if ext in SKIP_EXTENSIONS:
                continue
            if item.size > MAX_FILE_SIZE:
                continue
            try:
                content = item.decoded_content.decode("utf-8", errors="ignore")
                files.append({
                    "path": item.path,
                    "content": content,
                    "language": _detect_language(ext),
                    "size": item.size,
                })
            except Exception:
                pass  # decode edilemeyen dosyaları atla


def _detect_language(ext: str) -> str:
    mapping = {
        ".py": "python", ".js": "javascript", ".ts": "typescript",
        ".tsx": "typescript", ".jsx": "javascript", ".java": "java",
        ".go": "go", ".rs": "rust", ".cpp": "cpp", ".c": "c",
        ".cs": "csharp", ".rb": "ruby", ".php": "php",
        ".md": "markdown", ".txt": "text", ".yaml": "yaml",
        ".yml": "yaml", ".json": "json", ".html": "html", ".css": "css",
    }
    return mapping.get(ext, "text")
