class LoginSystem {
    String username = "admin";
    String password = "1234";

    boolean login(String user, String pass) {
        return username.equals(user) && password.equals(pass);
    }

    public static void main(String[] args) {
        LoginSystem obj = new LoginSystem();
        System.out.println(obj.login("admin", "1234"));
        System.out.println(obj.login("admin", "1111"));
        System.out.println(obj.login("user",  "1234"));
    }
}
