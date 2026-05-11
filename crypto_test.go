package main

import (
	"bytes"
	"testing"
)

func TestCrypto(t *testing.T) {
	key, err := GenerateRandomKey()
	if err != nil {
		t.Fatalf("Failed to generate key: %v", err)
	}

	plaintext := []byte("Hello, Synapse!")
	ciphertext, err := EncryptData(plaintext, key)
	if err != nil {
		t.Fatalf("Failed to encrypt data: %v", err)
	}

	decrypted, err := DecryptData(ciphertext, key)
	if err != nil {
		t.Fatalf("Failed to decrypt data: %v", err)
	}

	if !bytes.Equal(plaintext, decrypted) {
		t.Errorf("Decrypted data mismatch: expected %s, got %s", string(plaintext), string(decrypted))
	}

	// Test with wrong key
	wrongKey, _ := GenerateRandomKey()
	_, err = DecryptData(ciphertext, wrongKey)
	if err == nil {
		t.Error("Decryption should have failed with wrong key")
	}

	// Test invalid format
	_, err = DecryptData("not-encrypted", key)
	if err == nil {
		t.Error("Decryption should have failed with invalid format")
	}
}
