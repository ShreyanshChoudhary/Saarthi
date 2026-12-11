// ResourceNotFoundException.java
package com.saarthi.saarthi_backend.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}