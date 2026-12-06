import proxy from "../proxies/media"

const media = {
    discord: {
        id: "tty_8181",
        tag: "ranjan.code.",
    },
    stackOverflow: {
        id: "197582",
        name: "ranjan",
    },
    github: "yranjan06",
    X: "i_mranjan", // TODO VERIFY: CLAUDE.md lists x.com/imranjan
    
    email: "ranjanydv.code@gmail.com"

}

export default new Proxy(media, proxy);

