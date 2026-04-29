from langchain_text_splitters import RecursiveCharacterTextSplitter

CHUNK_SIZE = 800       # token değil karakter — yaklaşık 200 token
CHUNK_OVERLAP = 100


def chunk_files(files: list[dict]) -> list[dict]:
    """
    Her dosyayı küçük parçalara böler.
    Her chunk: { text, metadata: { path, language, chunk_index } }
    """
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", " ", ""],
    )

    chunks = []
    for file in files:
        parts = splitter.split_text(file["content"])
        for i, part in enumerate(parts):
            chunks.append({
                "text": part,
                "metadata": {
                    "path": file["path"],
                    "language": file["language"],
                    "chunk_index": i,
                },
            })
    return chunks
