# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e4]:
    - heading "Sign in to FamTrip" [level=2] [ref=e6]
    - generic [ref=e8]:
      - paragraph [ref=e9]: "Firebase: Error (auth/invalid-credential)."
      - generic [ref=e10]:
        - generic [ref=e11]: Email address
        - textbox "Email address" [ref=e14]:
          - /placeholder: you@example.com
          - text: test@example.com
      - generic [ref=e15]:
        - generic [ref=e16]: Password
        - textbox "Password" [ref=e19]:
          - /placeholder: "********"
          - text: password123
      - button "Sign in" [active] [ref=e20] [cursor=pointer]
      - generic [ref=e21]:
        - text: Don't have an account?
        - link "Sign up" [ref=e22] [cursor=pointer]:
          - /url: /register
  - generic [ref=e27] [cursor=pointer]:
    - button "Open Next.js Dev Tools" [ref=e28]:
      - img [ref=e29]
    - generic [ref=e32]:
      - button "Open issues overlay" [ref=e33]:
        - generic [ref=e34]:
          - generic [ref=e35]: "0"
          - generic [ref=e36]: "1"
        - generic [ref=e37]: Issue
      - button "Collapse issues badge" [ref=e38]:
        - img [ref=e39]
  - alert [ref=e41]
```