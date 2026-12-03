export const generateSlideData = async (rawText, token, expectedQuestionCount) => {
    const rawBackendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
    const backendUrl = rawBackendUrl.replace(/\/+$/, '');
    const response = await fetch(`${backendUrl}/api/generate`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ rawText, expectedQuestionCount })
    });

    if (!response.ok) {
        let errorData;
        try {
            errorData = await response.json();
        } catch {
            throw new Error(`Server returned status ${response.status}`);
        }
        throw new Error(errorData.detail || `Server error: ${response.status}`);
    }

    const json = await response.json();
    return json.data;
};
