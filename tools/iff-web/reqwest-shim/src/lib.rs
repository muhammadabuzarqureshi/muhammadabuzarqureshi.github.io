//! The calls IFF-Sentinel makes on reqwest, with the same names and types. `send` passes the
//! request to the page as JSON and gets the answer back the same way.
use std::fmt;

pub use http::{Method, StatusCode};
pub use url::Url;

pub mod header {
    pub use http::header::*;
}

pub mod redirect {
    /// Redirects are never followed: IFF-Sentinel reads them itself.
    pub struct Policy;
    impl Policy {
        pub fn none() -> Self {
            Policy
        }
    }
}

#[derive(Debug)]
pub struct Error(String);

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for Error {}

pub trait IntoUrl {
    fn into_url(self) -> Result<Url, Error>;
}
impl IntoUrl for &str {
    fn into_url(self) -> Result<Url, Error> {
        Url::parse(self).map_err(|e| Error(format!("bad address {self}: {e}")))
    }
}
impl IntoUrl for &String {
    fn into_url(self) -> Result<Url, Error> {
        self.as_str().into_url()
    }
}
impl IntoUrl for String {
    fn into_url(self) -> Result<Url, Error> {
        self.as_str().into_url()
    }
}
impl IntoUrl for Url {
    fn into_url(self) -> Result<Url, Error> {
        Ok(self)
    }
}
impl IntoUrl for &Url {
    fn into_url(self) -> Result<Url, Error> {
        Ok(self.clone())
    }
}

#[link(wasm_import_module = "http")]
extern "C" {
    /// Handles one request (JSON) and returns the length of the answer (JSON).
    fn exchange(request: *const u8, len: usize) -> usize;
    /// Copies the last answer into memory.
    fn take(dest: *mut u8);
}

pub mod blocking {
    use super::*;
    use base64::Engine;
    use http::header::{HeaderMap, HeaderName, HeaderValue, AUTHORIZATION, CONTENT_TYPE, USER_AGENT};

    pub struct Body(Vec<u8>);
    impl From<String> for Body {
        fn from(s: String) -> Self {
            Body(s.into_bytes())
        }
    }
    impl From<&'static str> for Body {
        fn from(s: &'static str) -> Self {
            Body(s.as_bytes().to_vec())
        }
    }
    impl From<Vec<u8>> for Body {
        fn from(v: Vec<u8>) -> Self {
            Body(v)
        }
    }

    pub struct ClientBuilder {
        agent: String,
    }

    impl ClientBuilder {
        pub fn timeout(self, _: std::time::Duration) -> Self {
            self
        }
        pub fn redirect(self, _: redirect::Policy) -> Self {
            self
        }
        pub fn user_agent<V: Into<String>>(mut self, agent: V) -> Self {
            self.agent = agent.into();
            self
        }
        pub fn build(self) -> Result<Client, Error> {
            Ok(Client { agent: self.agent })
        }
    }

    #[derive(Clone)]
    pub struct Client {
        agent: String,
    }

    impl Client {
        pub fn builder() -> ClientBuilder {
            ClientBuilder { agent: String::new() }
        }
        pub fn get<U: IntoUrl>(&self, url: U) -> RequestBuilder {
            self.request(Method::GET, url)
        }
        pub fn post<U: IntoUrl>(&self, url: U) -> RequestBuilder {
            self.request(Method::POST, url)
        }
        pub fn request<U: IntoUrl>(&self, method: Method, url: U) -> RequestBuilder {
            let mut headers = HeaderMap::new();
            if let Ok(v) = HeaderValue::from_str(&self.agent) {
                headers.insert(USER_AGENT, v);
            }
            RequestBuilder { method, url: url.into_url(), headers, body: None }
        }
    }

    pub struct RequestBuilder {
        method: Method,
        url: Result<Url, Error>,
        headers: HeaderMap,
        body: Option<Vec<u8>>,
    }

    impl RequestBuilder {
        pub fn header<K, V>(mut self, key: K, value: V) -> Self
        where
            K: TryInto<HeaderName>,
            V: TryInto<HeaderValue>,
        {
            match (key.try_into(), value.try_into()) {
                (Ok(k), Ok(v)) => {
                    self.headers.append(k, v);
                }
                _ => self.url = Err(Error("bad header".into())),
            }
            self
        }
        pub fn body<T: Into<Body>>(mut self, body: T) -> Self {
            self.body = Some(body.into().0);
            self
        }
        pub fn form<T: serde::Serialize + ?Sized>(mut self, form: &T) -> Self {
            match serde_urlencoded::to_string(form) {
                Ok(text) => {
                    self.headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/x-www-form-urlencoded"));
                    self.body = Some(text.into_bytes());
                }
                Err(e) => self.url = Err(Error(e.to_string())),
            }
            self
        }
        pub fn json<T: serde::Serialize + ?Sized>(mut self, json: &T) -> Self {
            match serde_json::to_vec(json) {
                Ok(bytes) => {
                    self.headers.entry(CONTENT_TYPE).or_insert(HeaderValue::from_static("application/json"));
                    self.body = Some(bytes);
                }
                Err(e) => self.url = Err(Error(e.to_string())),
            }
            self
        }
        pub fn bearer_auth<T: fmt::Display>(self, token: T) -> Self {
            self.header(AUTHORIZATION, format!("Bearer {token}"))
        }
        pub fn basic_auth<U: fmt::Display, P: fmt::Display>(self, user: U, password: Option<P>) -> Self {
            let pair = match password {
                Some(p) => format!("{user}:{p}"),
                None => format!("{user}:"),
            };
            let encoded = base64::engine::general_purpose::STANDARD.encode(pair);
            self.header(AUTHORIZATION, format!("Basic {encoded}"))
        }
        pub fn send(self) -> Result<Response, Error> {
            let url = self.url?;
            let headers: Vec<(String, String)> = self
                .headers
                .iter()
                .map(|(k, v)| (k.as_str().to_string(), String::from_utf8_lossy(v.as_bytes()).into_owned()))
                .collect();
            let request = serde_json::json!({
                "method": self.method.as_str(),
                "url": url.as_str(),
                "headers": headers,
                "body": self.body.as_deref().map(|b| String::from_utf8_lossy(b).into_owned()),
            })
            .to_string();
            let answer = unsafe {
                let len = exchange(request.as_ptr(), request.len());
                let mut buf = vec![0u8; len];
                take(buf.as_mut_ptr());
                buf
            };
            #[derive(serde::Deserialize)]
            struct Answer {
                status: u16,
                headers: Vec<(String, String)>,
                body: String,
                error: Option<String>,
            }
            let a: Answer = serde_json::from_slice(&answer).map_err(|e| Error(e.to_string()))?;
            if let Some(e) = a.error {
                return Err(Error(e));
            }
            let mut map = HeaderMap::new();
            for (k, v) in a.headers {
                if let (Ok(k), Ok(v)) = (HeaderName::from_bytes(k.as_bytes()), HeaderValue::from_str(&v)) {
                    map.append(k, v);
                }
            }
            Ok(Response {
                status: StatusCode::from_u16(a.status).map_err(|e| Error(e.to_string()))?,
                headers: map,
                body: a.body,
            })
        }
    }

    pub struct Response {
        status: StatusCode,
        headers: HeaderMap,
        body: String,
    }

    impl Response {
        pub fn status(&self) -> StatusCode {
            self.status
        }
        pub fn headers(&self) -> &HeaderMap {
            &self.headers
        }
        pub fn text(self) -> Result<String, Error> {
            Ok(self.body)
        }
    }
}
