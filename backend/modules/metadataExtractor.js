export const extractMetadata = (file) => ({
    size: file.size,
    filename: file.originalname,
    mimeType: file.mimetype,
    uploadedAt: new Date().toISOString(),
});
