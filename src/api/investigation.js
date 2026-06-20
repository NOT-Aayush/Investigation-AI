const API_URL =  "http://localhost:8005";

export const investigate = async (prompt, files) => {
  const formData = new FormData();
  formData.append("prompt", prompt);

  files.forEach((file) => {
    formData.append("files", file);
  });
  const response = await fetch(
    `${API_URL}/user/investigate`,
    {
      method: "POST",
      body: formData
    }
  );
  if (!response.ok) {
    throw new Error("Investigation failed");
  }

  return response.json();
};