const uploadBtn = document.getElementById("upload");
const fileInput = document.getElementById("fileInput");
const upActions = document.getElementById("upActions");
const upSend = document.getElementById("upSend");
const upDelete = document.getElementById("upDelete");
const uploadMusic = document.getElementById("uploadMusic");
const transcriptionBody = document.getElementById("transcriptionBody");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const recTimer = document.getElementById("recTimer");
const recAudio = document.getElementById("recAudio");
const record = document.getElementById("record");
const recActions = document.getElementById("recActions");
const recDelete = document.getElementById("recDelete");
const recSend = document.getElementById("recSend");

let uploadFile;
let recorder, chunks = [], recordedBlob = null, timerId = null, startedAt = 0, recording = false;

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " КБ";
    return (bytes / (1024 * 1024)).toFixed(2) + " МБ";
}

function setTranscript(text) {
    if (text) {
        transcriptionBody.textContent = text;
        transcriptionBody.className = "border border-[#e5e5e5] bg-[#fafafa] min-h-[88px] rounded-lg p-4 text-left text-xs text-black whitespace-pre-wrap";
    } else {
        transcriptionBody.textContent = "Текст появится здесь после распознавания аудио";
        transcriptionBody.className = "border border-[#e5e5e5] bg-[#fafafa] min-h-[88px] rounded-lg p-4 flex items-center justify-center text-xs text-[#737373]";
    }
}

// Загрузка файла
uploadBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;

    uploadFile = file; // исправлено: используем объявленную переменную

    fileName.textContent = file.name;
    fileSize.textContent = formatBytes(file.size);

    uploadMusic.hidden = false;
    upActions.hidden = false;
});

upSend.addEventListener("click", () => {
    if (uploadFile) {
        upSend.disabled = true;
        sendFile(uploadFile, uploadFile.name);
    }
});

upDelete.addEventListener("click", () => {
    uploadFile = undefined;
    fileInput.value = "";
    upActions.hidden = true;
    uploadMusic.hidden = true;
});

// Отправка файла (лучше использовать fetch)
async function sendFile(file, filename) {
    const formData = new FormData();
    formData.append("audio", file, filename);

    try {
        const response = await fetch("/api/voice/upload", {
            method: "POST",
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        const data = await response.json();
        setTranscript(data.text);
    } catch (err) {
        console.error(err);
        alert("Не удалось отправить файл");
    } finally {
        upSend.disabled = false;
        recSend.disabled = false;
    }
}

// Запись с микрофона
function startRecording() {
    if (recording) return;

    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
            recorder = new MediaRecorder(stream);
            chunks = [];

            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = () => {
                recordedBlob = new Blob(chunks, { type: "audio/webm" });
                recAudio.src = URL.createObjectURL(recordedBlob);
                recAudio.hidden = false;
                recActions.hidden = false;
                stream.getTracks().forEach(t => t.stop());
            };

            recorder.start();
            recording = true;
            recAudio.hidden = true;
            recActions.hidden = true;
            startedAt = Date.now();
            timerId = setInterval(() => {
                recTimer.textContent = formatTime((Date.now() - startedAt) / 1000);
            }, 250);
        })
        .catch(err => {
            console.error("Ошибка доступа к микрофону:", err);
            alert("Не удалось получить доступ к микрофону. Проверьте разрешения браузера.");
        });
}

function stopRecording() {
    if (!recording || !recorder) return;
    recorder.stop();
    recording = false;
    clearInterval(timerId);
}

record.addEventListener("click", () => recording ? stopRecording() : startRecording());

recSend.addEventListener("click", () => {
    if (recordedBlob) {
        recSend.disabled = true;
        sendFile(recordedBlob, `recording_${Date.now()}.webm`);
    }
});

recDelete.addEventListener("click", () => {
    recordedBlob = null;
    recAudio.hidden = true;
    recAudio.src = "";
    recActions.hidden = true; // было hidden = null — исправлено
    recTimer.textContent = "00:00";
});

function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const minutes = String(Math.floor(sec / 60)).padStart(2, "0");
    const seconds = String(sec % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
}
