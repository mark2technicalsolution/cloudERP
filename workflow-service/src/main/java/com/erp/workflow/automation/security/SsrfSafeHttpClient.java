package com.erp.workflow.automation.security;

import lombok.Builder;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import javax.net.ssl.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Enterprise SSRF-Safe HTTP Client.
 * Guarantees defense against DNS TOCTOU, DNS Rebinding, and Redirect bypasses:
 * 1. Enforces validated destination IP at actual TCP socket connection time.
 * 2. Preserves TLS SNI and server certificate hostname verification without rewriting URL hostname.
 * 3. Automatic redirects disabled by default (Redirect.NEVER).
 * 4. Re-validates every redirect hop destination against SSRF policy when redirects are explicitly enabled.
 * 5. Enforces connection timeout (5s), read timeout (10s), and response body size cap (5MB).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SsrfSafeHttpClient {

    private final SsrfValidator ssrfValidator;

    public static final int DEFAULT_CONNECT_TIMEOUT_MS = 5000;
    public static final int DEFAULT_READ_TIMEOUT_MS = 10000;
    public static final int MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB
    public static final int MAX_REDIRECT_HOPS = 3;

    @Getter
    @Builder
    public static class SsrfHttpRequest {
        private String url;
        @Builder.Default
        private String method = "GET";
        @Builder.Default
        private Map<String, String> headers = new HashMap<>();
        private String body;
        @Builder.Default
        private boolean followRedirects = false;
        @Builder.Default
        private int connectTimeoutMs = DEFAULT_CONNECT_TIMEOUT_MS;
        @Builder.Default
        private int readTimeoutMs = DEFAULT_READ_TIMEOUT_MS;
        @Builder.Default
        private int maxResponseBytes = MAX_RESPONSE_BYTES;
    }

    @Getter
    @Builder
    public static class SsrfHttpResponse {
        private int statusCode;
        private String statusMessage;
        private Map<String, List<String>> headers;
        private String body;
        private InetAddress connectedIp;
    }

    /**
     * Executes an HTTP/HTTPS request with connect-time IP pinning and SSRF defense.
     */
    public SsrfHttpResponse execute(SsrfHttpRequest request) throws IOException {
        return executeWithHopCount(request, 0);
    }

    private SsrfHttpResponse executeWithHopCount(SsrfHttpRequest request, int currentHop) throws IOException {
        if (currentHop > MAX_REDIRECT_HOPS) {
            throw new SsrfProtectionException("Exceeded maximum allowed redirect hops (" + MAX_REDIRECT_HOPS + ")");
        }

        URI uri = ssrfValidator.validateUrl(request.getUrl());
        String scheme = uri.getScheme().toLowerCase();
        boolean isHttps = "https".equals(scheme);
        String host = uri.getHost();
        int port = uri.getPort() > 0 ? uri.getPort() : (isHttps ? 443 : 80);

        // Step 1: Resolve DNS and validate ALL resolved IP addresses
        InetAddress[] addresses = InetAddress.getAllByName(host);
        if (addresses == null || addresses.length == 0) {
            throw new SsrfProtectionException("Could not resolve host: " + host);
        }
        for (InetAddress address : addresses) {
            ssrfValidator.validateIpAddress(address, host);
        }

        // Pin the selected primary IP
        InetAddress pinnedIp = addresses[0];

        // Step 2: Establish raw TCP socket directly to the pinned IP (Zero TOCTOU, No Rebinding)
        Socket rawSocket = new Socket();
        rawSocket.connect(new InetSocketAddress(pinnedIp, port), request.getConnectTimeoutMs());
        rawSocket.setSoTimeout(request.getReadTimeoutMs());

        // Step 3: Enforce actual connected socket address matches validated IP
        InetAddress connectedAddress = rawSocket.getInetAddress();
        ssrfValidator.validateIpAddress(connectedAddress, host);

        Socket socket = rawSocket;

        // Step 4: If HTTPS, wrap socket with SSLSocket, maintaining TLS SNI and Certificate verification
        if (isHttps) {
            SSLSocketFactory sslFactory = (SSLSocketFactory) SSLSocketFactory.getDefault();
            SSLSocket sslSocket = (SSLSocket) sslFactory.createSocket(rawSocket, host, port, true);
            SSLParameters sslParams = sslSocket.getSSLParameters();
            // TLS SNI: sends original host, not IP address
            sslParams.setServerNames(List.of(new SNIHostName(host)));
            // Endpoint identification: verifies SSL certificate matches original hostname
            sslParams.setEndpointIdentificationAlgorithm("HTTPS");
            sslSocket.setSSLParameters(sslParams);
            sslSocket.startHandshake();
            socket = sslSocket;
        }

        // Step 5: Send HTTP Request over the secure socket
        OutputStream out = socket.getOutputStream();
        BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));

        String path = (uri.getRawPath() != null && !uri.getRawPath().isEmpty()) ? uri.getRawPath() : "/";
        if (uri.getRawQuery() != null) {
            path += "?" + uri.getRawQuery();
        }

        writer.write(request.getMethod().toUpperCase() + " " + path + " HTTP/1.1\r\n");
        writer.write("Host: " + host + (port == 80 || port == 443 ? "" : ":" + port) + "\r\n");
        writer.write("User-Agent: Nexmool-CloudERP-Automation-Connector/1.0\r\n");
        writer.write("Connection: close\r\n");

        if (request.getHeaders() != null) {
            for (Map.Entry<String, String> h : request.getHeaders().entrySet()) {
                if (!"Host".equalsIgnoreCase(h.getKey()) && !"Connection".equalsIgnoreCase(h.getKey())) {
                    writer.write(h.getKey() + ": " + h.getValue() + "\r\n");
                }
            }
        }

        byte[] bodyBytes = (request.getBody() != null) ? request.getBody().getBytes(StandardCharsets.UTF_8) : null;
        if (bodyBytes != null && bodyBytes.length > 0) {
            writer.write("Content-Length: " + bodyBytes.length + "\r\n");
            writer.write("\r\n");
            writer.flush();
            out.write(bodyBytes);
            out.flush();
        } else {
            writer.write("\r\n");
            writer.flush();
        }

        // Step 6: Parse HTTP Response with body size cap
        InputStream in = socket.getInputStream();
        BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));

        String statusLine = reader.readLine();
        if (statusLine == null) {
            socket.close();
            throw new IOException("Remote server closed connection without sending HTTP response");
        }

        String[] statusParts = statusLine.split(" ", 3);
        int statusCode = Integer.parseInt(statusParts[1]);
        String statusMessage = statusParts.length > 2 ? statusParts[2] : "";

        Map<String, List<String>> headers = new HashMap<>();
        String headerLine;
        String locationHeader = null;

        while ((headerLine = reader.readLine()) != null && !headerLine.isEmpty()) {
            int colon = headerLine.indexOf(':');
            if (colon > 0) {
                String k = headerLine.substring(0, colon).trim();
                String v = headerLine.substring(colon + 1).trim();
                headers.computeIfAbsent(k.toLowerCase(), key -> new ArrayList<>()).add(v);
                if ("location".equalsIgnoreCase(k)) {
                    locationHeader = v;
                }
            }
        }

        // Step 7: Handle Redirects
        if (statusCode >= 300 && statusCode < 400 && locationHeader != null) {
            socket.close();
            if (!request.isFollowRedirects()) {
                log.info("HTTP redirect received ({}) but automatic redirects are disabled by SSRF policy", statusCode);
                return SsrfHttpResponse.builder()
                        .statusCode(statusCode)
                        .statusMessage(statusMessage)
                        .headers(headers)
                        .body("")
                        .connectedIp(connectedAddress)
                        .build();
            }

            // Explicit redirect requested: resolve and validate redirect URL
            URI redirectUri = uri.resolve(locationHeader);
            log.info("Following validated redirect hop {} -> {}", currentHop + 1, redirectUri);
            SsrfHttpRequest redirectReq = SsrfHttpRequest.builder()
                    .url(redirectUri.toString())
                    .method("GET") // Standard redirect behavior
                    .headers(request.getHeaders())
                    .followRedirects(true)
                    .connectTimeoutMs(request.getConnectTimeoutMs())
                    .readTimeoutMs(request.getReadTimeoutMs())
                    .maxResponseBytes(request.getMaxResponseBytes())
                    .build();
            return executeWithHopCount(redirectReq, currentHop + 1);
        }

        // Step 8: Stream response body with strict MAX_RESPONSE_BYTES enforcement
        ByteArrayOutputStream bodyOut = new ByteArrayOutputStream();
        char[] buffer = new char[4096];
        int charsRead;
        int totalBytes = 0;

        while ((charsRead = reader.read(buffer)) != -1) {
            byte[] chunk = new String(buffer, 0, charsRead).getBytes(StandardCharsets.UTF_8);
            totalBytes += chunk.length;
            if (totalBytes > request.getMaxResponseBytes()) {
                socket.close();
                throw new SsrfProtectionException("Response size exceeded maximum allowed limit of " + request.getMaxResponseBytes() + " bytes");
            }
            bodyOut.write(chunk);
        }

        socket.close();

        return SsrfHttpResponse.builder()
                .statusCode(statusCode)
                .statusMessage(statusMessage)
                .headers(headers)
                .body(bodyOut.toString(StandardCharsets.UTF_8))
                .connectedIp(connectedAddress)
                .build();
    }
}
